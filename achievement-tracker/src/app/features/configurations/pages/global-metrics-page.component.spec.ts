import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { GlobalMetricsPageComponent } from './global-metrics-page.component';

describe('GlobalMetricsPageComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [GlobalMetricsPageComponent],
      providers: [provideRouter([])],
    });
  });

  const create = () => {
    const fixture = TestBed.createComponent(GlobalMetricsPageComponent);
    fixture.detectChanges();
    return fixture;
  };

  it('renders the page heading "Global Metrics"', () => {
    const fixture = create();
    const heading = fixture.nativeElement.querySelector('h1') as HTMLHeadingElement;
    expect(heading.textContent?.trim()).toBe('Global Metrics');
  });

  it('exposes an accessible label for the search input', () => {
    const fixture = create();
    const input = fixture.nativeElement.querySelector('#search-global-metrics') as HTMLInputElement;
    const label = fixture.nativeElement.querySelector(
      'label[for="search-global-metrics"]',
    ) as HTMLLabelElement;
    expect(input.placeholder).toBe('Search by metric name');
    expect(label.classList).toContain('sr-only');
  });

  it('renders the table with Performance Metrics, Status, and Actions columns', () => {
    const fixture = create();
    const headers = fixture.nativeElement.querySelectorAll(
      'th',
    ) as NodeListOf<HTMLTableCellElement>;
    const texts = Array.from(headers).map((h) => h.textContent?.trim());
    expect(texts).toEqual(['Performance Metrics', 'Status', 'Actions']);
  });

  it('renders a row for each global metric', () => {
    const fixture = create();
    const rows = fixture.nativeElement.querySelectorAll(
      'tbody tr',
    ) as NodeListOf<HTMLTableRowElement>;
    expect(rows.length).toBe(6);
  });

  it('renders the correct metric names', () => {
    const fixture = create();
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

  it('renders Active and Deactivated status badges correctly', () => {
    const fixture = create();
    const statusCells = fixture.nativeElement.querySelectorAll(
      'tbody td:nth-child(2)',
    ) as NodeListOf<HTMLTableCellElement>;
    const statuses = Array.from(statusCells).map((td) =>
      td.querySelector('span')?.textContent?.trim(),
    );
    expect(statuses).toEqual(['Active', 'Active', 'Active', 'Active', 'Deactivated', 'Active']);
  });

  it('shows the filter dropdown button with default label "Filter by Status"', () => {
    const fixture = create();
    const button = fixture.nativeElement.querySelector(
      '[aria-haspopup="listbox"]',
    ) as HTMLButtonElement;
    expect(button.querySelector('span')?.textContent?.trim()).toBe('Filter by Status');
  });

  it('opens the status filter dropdown when its button is clicked', () => {
    const fixture = create();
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

  it('updates the filter label when a status option is selected', () => {
    const fixture = create();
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

  it('opens and closes the row actions menu', () => {
    const fixture = create();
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

  it('renders the breadcrumb with a link back to /configurations', () => {
    const fixture = create();
    const link = fixture.nativeElement.querySelector(
      'nav[aria-label="Breadcrumb"] a',
    ) as HTMLAnchorElement;
    expect(link.textContent?.trim()).toBe('Configurations');
  });
});
