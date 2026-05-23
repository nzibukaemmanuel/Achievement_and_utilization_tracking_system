import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { Apollo } from 'apollo-angular';
import { GlobalMetricsPageComponent } from './global-metrics-page.component';
import { AvailableMetricsService } from '@configurations/services/available-metrics.service';
import { INITIAL_GLOBAL_METRICS } from '@configurations/data/global-metrics.data';
import { signal } from '@angular/core';

const flushPromises = () => new Promise<void>((r) => setTimeout(r, 0));

describe('GlobalMetricsPageComponent', () => {
  const apolloMock = {
    query: vi.fn().mockReturnValue(
      of({
        data: {
          allPerformanceMetrics: {
            content: INITIAL_GLOBAL_METRICS.map((m) => ({
              id: m.id,
              name: m.name,
              isActive: m.status === 'Active',
            })),
            meta: { totalElements: 6, totalPages: 1, currentPage: 0 },
          },
        },
        loading: false,
      }),
    ),
    mutate: vi.fn().mockReturnValue(of({ data: null })),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    apolloMock.query.mockReturnValue(
      of({
        data: {
          allPerformanceMetrics: {
            content: INITIAL_GLOBAL_METRICS.map((m) => ({
              id: m.id,
              name: m.name,
              isActive: m.status === 'Active',
            })),
            meta: { totalElements: 6, totalPages: 1, currentPage: 0 },
          },
        },
        loading: false,
      }),
    );

    TestBed.configureTestingModule({
      imports: [GlobalMetricsPageComponent],
      providers: [
        provideRouter([]),
        { provide: Apollo, useValue: apolloMock },
        {
          provide: AvailableMetricsService,
          useValue: { metrics: signal([]), add: vi.fn() },
        },
      ],
    });
  });

  const create = async () => {
    const fixture = TestBed.createComponent(GlobalMetricsPageComponent);
    fixture.detectChanges();
    await flushPromises();
    fixture.detectChanges();
    return fixture;
  };

  it('renders the page heading "Global Metrics"', async () => {
    const fixture = await create();
    const heading = fixture.nativeElement.querySelector('h1') as HTMLHeadingElement;
    expect(heading.textContent?.trim()).toBe('Global Metrics');
  });

  it('exposes an accessible label for the search input', async () => {
    const fixture = await create();
    const input = fixture.nativeElement.querySelector('#search-global-metrics') as HTMLInputElement;
    const label = fixture.nativeElement.querySelector(
      'label[for="search-global-metrics"]',
    ) as HTMLLabelElement;
    expect(input.placeholder).toBe('Search by metric name');
    expect(label.classList).toContain('sr-only');
  });

  it('renders the table with Performance Metrics, Status, and Actions columns', async () => {
    const fixture = await create();
    const headers = fixture.nativeElement.querySelectorAll(
      'th',
    ) as NodeListOf<HTMLTableCellElement>;
    const texts = Array.from(headers).map((h) => h.textContent?.trim());
    expect(texts).toEqual(['Performance Metrics', 'Status', 'Actions']);
  });

  it('renders a row for each global metric', async () => {
    const fixture = await create();
    const rows = fixture.nativeElement.querySelectorAll(
      'tbody tr',
    ) as NodeListOf<HTMLTableRowElement>;
    expect(rows.length).toBe(6);
  });

  it('renders the correct metric names', async () => {
    const fixture = await create();
    const cells = fixture.nativeElement.querySelectorAll(
      'tbody td:first-child',
    ) as NodeListOf<HTMLTableCellElement>;
    const names = Array.from(cells).map((c) => c.textContent?.trim());
    expect(names).toEqual([
      'PI Objective',
      'Operational Stability',
      'Stakeholder Satisfaction',
      'SonarQube Reports',
      'Security Rating',
      'AI Usage',
    ]);
  });

  it('renders Active and Deactivated status badges correctly', async () => {
    const fixture = await create();
    const statusCells = fixture.nativeElement.querySelectorAll(
      'tbody td:nth-child(2)',
    ) as NodeListOf<HTMLTableCellElement>;
    const statuses = Array.from(statusCells).map((td) =>
      td.querySelector('span')?.textContent?.trim(),
    );
    expect(statuses).toEqual(['Active', 'Active', 'Active', 'Active', 'Deactivated', 'Active']);
  });

  it('shows the filter dropdown button with default label "Filter by Status"', async () => {
    const fixture = await create();
    const button = fixture.nativeElement.querySelector(
      '[aria-haspopup="listbox"]',
    ) as HTMLButtonElement;
    expect(button.querySelector('span')?.textContent?.trim()).toBe('Filter by Status');
  });

  it('opens the status filter dropdown when its button is clicked', async () => {
    const fixture = await create();
    const button = fixture.nativeElement.querySelector(
      '[aria-haspopup="listbox"]',
    ) as HTMLButtonElement;

    button.click();
    fixture.detectChanges();

    const menu = fixture.nativeElement.querySelector('[role="menu"]') as HTMLElement;
    expect(menu).toBeTruthy();
    const items = menu.querySelectorAll('[role="menuitem"]') as NodeListOf<HTMLButtonElement>;
    expect(items.length).toBe(3);
    expect(items[0].textContent?.trim()).toBe('All');
    expect(items[1].textContent?.trim()).toBe('Active');
    expect(items[2].textContent?.trim()).toBe('Deactivated');
  });

  it('updates the filter label when a status option is selected', async () => {
    const fixture = await create();
    const filterButton = fixture.nativeElement.querySelector(
      '[aria-haspopup="listbox"]',
    ) as HTMLButtonElement;

    filterButton.click();
    fixture.detectChanges();

    const activeItem = fixture.nativeElement.querySelectorAll(
      '[role="menuitem"]',
    )[1] as HTMLButtonElement;
    activeItem.click();
    fixture.detectChanges();

    expect(filterButton.querySelector('span')?.textContent?.trim()).toBe('Active');
  });

  it('opens and closes the row actions menu', async () => {
    const fixture = await create();
    const actionButton = fixture.nativeElement.querySelector(
      '[aria-haspopup="menu"]',
    ) as HTMLButtonElement;

    actionButton.click();
    fixture.detectChanges();

    const menu = fixture.nativeElement.querySelector('[role="menu"]') as HTMLElement;
    expect(menu).toBeTruthy();

    actionButton.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="menu"]')).toBeNull();
  });

  it('renders the breadcrumb with a link back to /configurations', async () => {
    const fixture = await create();
    const link = fixture.nativeElement.querySelector(
      'nav[aria-label="Breadcrumb"] a',
    ) as HTMLAnchorElement;
    expect(link.textContent?.trim()).toBe('Configurations');
  });
});
