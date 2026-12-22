import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { Apollo } from 'apollo-angular';
import { patchState } from '@ngrx/signals';
import { unprotected } from '@ngrx/signals/testing';
import { GlobalMetricsPageComponent } from './global-metrics-page.component';
import type { GlobalMetric } from '@core/types/configuration.types';

const flushPromises = () => new Promise<void>((r) => setTimeout(r, 0));
export const TEST_GLOBAL_METRICS: readonly GlobalMetric[] = [
  { id: 'pi-objectives', name: 'PI Objective', status: 'Active' },
  { id: 'operational-stability', name: 'Operational Stability', status: 'Active' },
  { id: 'stakeholder-satisfaction', name: 'Stakeholder Satisfaction', status: 'Active' },
  { id: 'sonarqube-reports', name: 'SonarQube Reports', status: 'Active' },
  { id: 'security-rating', name: 'Security Rating', status: 'Deactivated' },
  { id: 'ai-usage', name: 'AI Usage', status: 'Active' },
];

const makeMetric = (overrides: Partial<GlobalMetric> = {}): GlobalMetric => ({
  id: 'gm-1',
  name: 'PI Objective',
  status: 'Active',
  ...overrides,
});

const toGqlMetric = (m: GlobalMetric) => ({
  id: m.id,
  name: m.name,
  isActive: m.status === 'Active',
});

// Simulates server-side search + status filtering for the performanceMetricsPage query,
// since search/status filtering now happens on the backend rather than in the store.
type QueryVars = { variables?: { input?: { search?: string; isActive?: boolean } } };
const buildQueryResponse = (options?: QueryVars) => {
  const search = options?.variables?.input?.search?.toLowerCase().trim() ?? '';
  const isActive = options?.variables?.input?.isActive;
  const pageContent = TEST_GLOBAL_METRICS.filter((m) => {
    const matchesSearch = !search || m.name.toLowerCase().includes(search);
    const matchesStatus = isActive === undefined || (m.status === 'Active') === isActive;
    return matchesSearch && matchesStatus;
  });
  return of({
    data: {
      allPerformanceMetrics: {
        content: TEST_GLOBAL_METRICS.map(toGqlMetric),
        meta: { totalElements: 6, totalPages: 1, currentPage: 0 },
      },
      performanceMetrics: {
        content: TEST_GLOBAL_METRICS.filter((m) => m.status === 'Active').map(toGqlMetric),
        meta: { totalElements: 5, totalPages: 1, currentPage: 0 },
      },
      requiredPerformanceMetrics: [],
      performanceMetricsPage: {
        content: pageContent.map(toGqlMetric),
        meta: { totalElements: pageContent.length, totalPages: 1, currentPage: 0 },
      },
    },
    loading: false,
  });
};

describe('GlobalMetricsPageComponent', () => {
  const apolloMock = {
    query: vi.fn((options?: QueryVars) => buildQueryResponse(options)),
    mutate: vi.fn().mockReturnValue(of({ data: null })),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    apolloMock.query.mockImplementation((options?: QueryVars) => buildQueryResponse(options));

    TestBed.configureTestingModule({
      imports: [GlobalMetricsPageComponent],
      providers: [provideRouter([]), { provide: Apollo, useValue: apolloMock }],
    });
  });

  const create = async () => {
    const fixture = TestBed.createComponent(GlobalMetricsPageComponent);
    fixture.detectChanges();
    await flushPromises();
    fixture.detectChanges();
    return fixture;
  };

  const getStore = (fixture: Awaited<ReturnType<typeof create>>) =>
    fixture.componentInstance['store'];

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

  it('renders a row for each Active metric by default', async () => {
    const fixture = await create();
    const rows = fixture.nativeElement.querySelectorAll(
      'tbody tr',
    ) as NodeListOf<HTMLTableRowElement>;
    expect(rows.length).toBe(5);
  });

  it('renders the correct metric names for the default Active filter', async () => {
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
      'AI Usage',
    ]);
  });

  it('shows Deactivated metrics once the status filter is cleared to All', async () => {
    const fixture = await create();
    const s = getStore(fixture);
    s.filterByStatus('');
    await flushPromises();
    fixture.detectChanges();
    const cells = fixture.nativeElement.querySelectorAll(
      'tbody td:first-child',
    ) as NodeListOf<HTMLTableCellElement>;
    const names = Array.from(cells).map((c) => c.textContent?.trim());
    expect(names).toContain('Security Rating');
    expect(names.length).toBe(6);
  });

  it('renders Active and Deactivated status badges correctly', async () => {
    const fixture = await create();
    const s = getStore(fixture);
    s.filterByStatus('');
    await flushPromises();
    fixture.detectChanges();
    const statusCells = fixture.nativeElement.querySelectorAll(
      'tbody td:nth-child(2)',
    ) as NodeListOf<HTMLTableCellElement>;
    const statuses = Array.from(statusCells).map((td) =>
      td.querySelector('span')?.textContent?.trim(),
    );
    expect(statuses).toEqual(['Active', 'Active', 'Active', 'Active', 'Deactivated', 'Active']);
  });

  it('shows the filter dropdown button with default label "Active"', async () => {
    const fixture = await create();
    const button = fixture.nativeElement.querySelector(
      '[aria-haspopup="listbox"]',
    ) as HTMLButtonElement;
    expect(button.querySelector('span')?.textContent?.trim()).toBe('Active');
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

  // ─── onSearch ─────────────────────────────────────────────────────────────

  it('onSearch() updates searchQuery', async () => {
    const fixture = await create();
    const s = getStore(fixture);
    s.search('PI');
    expect(s.searchQuery()).toBe('PI');
  });

  it('filteredMetrics filters by search query (case-insensitive)', async () => {
    const fixture = await create();
    const s = getStore(fixture);
    s.search('pi objective');
    await flushPromises();
    expect(s.filteredMetrics()).toHaveLength(1);
    expect(s.filteredMetrics()[0]?.name).toBe('PI Objective');
  });

  // ─── onStatusFilter ───────────────────────────────────────────────────────

  it('onStatusFilter() updates selectedStatus', async () => {
    const fixture = await create();
    const s = getStore(fixture);
    s.filterByStatus('Active');
    expect(s.selectedStatus()).toBe('Active');
  });

  it('filteredMetrics filters by status', async () => {
    const fixture = await create();
    const s = getStore(fixture);
    s.filterByStatus('Deactivated');
    await flushPromises();
    expect(s.filteredMetrics().length).toBeGreaterThan(0);
    expect(s.filteredMetrics().every((m) => m.status === 'Deactivated')).toBe(true);
  });

  // ─── createMetric / showAddModal ──────────────────────────────────────────

  it('createMetric() sets showAddModal to true', async () => {
    const fixture = await create();
    const s = getStore(fixture);
    s.openAddModal();
    expect(s.showAddModal()).toBe(true);
  });

  // ─── onAddMetric ──────────────────────────────────────────────────────────

  it('onAddMetric() creates a metric and hides modal on success', async () => {
    const created = { id: 'new-1', name: 'New Metric', isActive: true };
    apolloMock.mutate.mockReturnValue(of({ data: { createPerformanceMetric: created } }));
    const fixture = await create();
    const s = getStore(fixture);
    await s.add('New Metric');
    expect(s.showAddModal()).toBe(false);
    expect(s.metrics().some((m) => m.name === 'New Metric')).toBe(true);
  });

  // ─── toggleMenu / closeMenu ───────────────────────────────────────────────

  it('toggleMenu() opens the menu for a metric id', async () => {
    const fixture = await create();
    const s = getStore(fixture);
    s.toggleMenu('m-1');
    expect(s.openMenuId()).toBe('m-1');
  });

  it('toggleMenu() closes the menu when toggled with the same id', async () => {
    const fixture = await create();
    const s = getStore(fixture);
    patchState(unprotected(s), { openMenuId: 'm-1' });
    s.toggleMenu('m-1');
    expect(s.openMenuId()).toBeNull();
  });

  it('closeMenu() sets openMenuId to null', async () => {
    const fixture = await create();
    const s = getStore(fixture);
    patchState(unprotected(s), { openMenuId: 'm-1' });
    s.closeMenu();
    expect(s.openMenuId()).toBeNull();
  });

  // ─── updateMetricName ─────────────────────────────────────────────────────

  it('updateMetricName() updates the name of a metric in the list', async () => {
    const fixture = await create();
    const s = getStore(fixture);
    const firstId = s.metrics()[0].id;
    s.updateMetricName(firstId, 'Renamed Metric');
    expect(s.metrics().find((m) => m.id === firstId)?.name).toBe('Renamed Metric');
  });

  // ─── commitMetric ─────────────────────────────────────────────────────────

  it('commitMetric() does nothing when editingRowId is null', async () => {
    const fixture = await create();
    const s = getStore(fixture);
    patchState(unprotected(s), { editingRowId: null });
    await s.commitMetric();
    expect(s.editingRowId()).toBeNull();
    expect(apolloMock.mutate).not.toHaveBeenCalled();
  });

  it('commitMetric() saves the updated metric on success', async () => {
    const fixture = await create();
    const s = getStore(fixture);
    const firstMetric = s.metrics()[0];
    apolloMock.mutate.mockReturnValue(
      of({
        data: {
          updatePerformanceMetric: { id: firstMetric.id, name: firstMetric.name, isActive: true },
        },
      }),
    );
    patchState(unprotected(s), { editingRowId: firstMetric.id });
    await s.commitMetric();
    expect(s.editingRowId()).toBeNull();
  });

  // ─── rowActions (deactivate) ──────────────────────────────────────────────

  it('rowActions Deactivate handler calls deactivate mutation', async () => {
    const fixture = await create();
    const s = getStore(fixture);
    const comp = fixture.componentInstance;
    const activeMetric = s.metrics().find((m) => m.status === 'Active')!;
    apolloMock.mutate.mockReturnValue(
      of({
        data: {
          updatePerformanceMetric: {
            id: activeMetric.id,
            name: activeMetric.name,
            isActive: false,
          },
        },
      }),
    );
    const action = comp['rowActions'].find((a) => a.label === 'Deactivate')!;
    await action.handler(activeMetric);
    expect(apolloMock.mutate).toHaveBeenCalled();
  });

  it('rowActions lists only Activate and Deactivate for every metric', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    expect(comp['rowActions'].map((a) => a.label)).toEqual(['Activate', 'Deactivate']);
    expect(comp['rowActions'].every((a) => a.show === undefined)).toBe(true);
  });

  it('rowActions Activate is disabled for Active metrics but not for other deactivated ones', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    const action = comp['rowActions'].find((a) => a.label === 'Activate')!;
    expect(action.disabled?.(makeMetric({ name: 'AI Usage', status: 'Active' }))).toBe(true);
    expect(action.disabled?.(makeMetric({ name: 'AI Usage', status: 'Deactivated' }))).toBe(false);
  });

  it('rowActions Activate is disabled for the protected system metrics', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    const action = comp['rowActions'].find((a) => a.label === 'Activate')!;
    expect(action.disabled?.(makeMetric({ name: 'PI Objectives', status: 'Deactivated' }))).toBe(
      true,
    );
    expect(
      action.disabled?.(makeMetric({ name: 'Stakeholders Satisfaction', status: 'Deactivated' })),
    ).toBe(true);
  });

  it('rowActions Deactivate is disabled for Deactivated metrics', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    const action = comp['rowActions'].find((a) => a.label === 'Deactivate')!;
    expect(action.disabled?.(makeMetric({ name: 'AI Usage', status: 'Active' }))).toBe(false);
    expect(action.disabled?.(makeMetric({ name: 'AI Usage', status: 'Deactivated' }))).toBe(true);
  });

  it('rowActions Deactivate is disabled for the protected system metrics', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    const action = comp['rowActions'].find((a) => a.label === 'Deactivate')!;
    expect(action.disabled?.(makeMetric({ name: 'PI Objectives', status: 'Active' }))).toBe(true);
    expect(action.disabled?.(makeMetric({ name: 'Stakeholders Satisfaction' }))).toBe(true);
  });

  // ─── statusConfig ─────────────────────────────────────────────────────────

  it('statusConfig.value() returns the status of a metric', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    expect(comp['statusConfig'].value(makeMetric({ status: 'Active' }))).toBe('Active');
    expect(comp['statusConfig'].value(makeMetric({ status: 'Deactivated' }))).toBe('Deactivated');
  });

  // ─── onDocumentClick ─────────────────────────────────────────────────────

  it('onDocumentClick() closes open menu when clicking outside [data-dropdown]', async () => {
    const fixture = await create();
    const s = getStore(fixture);
    patchState(unprotected(s), { openMenuId: 'm-1' });
    const outside = document.createElement('div');
    document.body.appendChild(outside);
    outside.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    fixture.detectChanges();
    expect(s.openMenuId()).toBeNull();
    outside.remove();
  });
});
