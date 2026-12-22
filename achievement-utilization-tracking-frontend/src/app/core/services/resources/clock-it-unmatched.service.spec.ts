import { TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import { Apollo } from 'apollo-angular';
import type { ClockItUnmatchedEntry } from '@core/types/resource.types';
import { GET_CLOCK_IT_UNMATCHED_ENTRIES } from '@graphql/queries/resource.queries';
import { ClockItUnmatchedService, UNMATCHED_LOAD_ERROR } from './clock-it-unmatched.service';

const makeEntry = (overrides: Partial<ClockItUnmatchedEntry> = {}): ClockItUnmatchedEntry => ({
  id: 'u-1',
  clockitEmployeeId: '4021',
  clockitProjectId: '88',
  project: { id: 'p-1', name: 'Acme App' },
  periodMonth: 3,
  periodYear: 2026,
  reason: 'EMPLOYEE_NOT_FOUND',
  createdAt: '2026-12-02T10:15:30',
  ...overrides,
});

const pageOf = (
  content: ClockItUnmatchedEntry[],
  meta = { totalElements: content.length, totalPages: 1, currentPage: 0 },
) => ({ data: { clockitUnmatchedEntries: { content, meta } } });

describe('ClockItUnmatchedService', () => {
  let service: ClockItUnmatchedService;
  let mockApollo: { query: ReturnType<typeof vi.fn> };

  const setup = (result: unknown = pageOf([])) => {
    TestBed.resetTestingModule();
    mockApollo = { query: vi.fn().mockReturnValue(of(result)) };
    TestBed.configureTestingModule({
      providers: [ClockItUnmatchedService, { provide: Apollo, useValue: mockApollo }],
    });
    service = TestBed.inject(ClockItUnmatchedService);
  };

  const lastVariables = () => mockApollo.query.mock.calls.at(-1)?.[0].variables;

  afterEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  describe('initial state', () => {
    it('starts empty, idle and with no filters', () => {
      setup();
      expect(service.rows()).toEqual([]);
      expect(service.loading()).toBe(false);
      expect(service.error()).toBeNull();
      expect(service.hasFilters()).toBe(false);
      expect(service.currentPage()).toBe(1);
    });
  });

  describe('load()', () => {
    it('requests the unmatched entries query from the network', async () => {
      setup();
      await service.load();
      const call = mockApollo.query.mock.calls[0][0];
      expect(call.query).toBe(GET_CLOCK_IT_UNMATCHED_ENTRIES);
      expect(call.fetchPolicy).toBe('network-only');
    });

    it('sends only the page when no filter is picked, and no sort', async () => {
      setup();
      await service.load();
      expect(lastVariables()).toEqual({ page: { page: 0, pageSize: service.pageSize() } });
    });

    it('maps the entries to display rows in the order the backend returned them', async () => {
      setup(
        pageOf([
          makeEntry({ id: 'newest', periodMonth: 5 }),
          makeEntry({ id: 'older', periodMonth: 2, project: null, reason: 'PROJECT_NOT_FOUND' }),
        ]),
      );
      await service.load();
      expect(service.rows().map((r) => r.id)).toEqual(['newest', 'older']);
      expect(service.rows()[0]).toMatchObject({
        clockitEmployeeId: '4021',
        clockitProjectId: '88',
        projectName: 'Acme App',
        period: 'May-2026',
        reasonLabel: 'Employee not in AUTS',
      });
      expect(service.rows()[1]).toMatchObject({
        projectName: '—',
        reasonLabel: 'Project not in AUTS',
      });
    });

    it('keeps the page meta for pagination', async () => {
      setup(pageOf([makeEntry()], { totalElements: 45, totalPages: 5, currentPage: 0 }));
      await service.load();
      expect(service.totalElements()).toBe(45);
      expect(service.totalPages()).toBe(5);
    });

    it('is loading while the request is in flight and idle after', async () => {
      const response = new Subject<unknown>();
      setup();
      mockApollo.query.mockReturnValue(response);
      const pending = service.load();
      expect(service.loading()).toBe(true);
      response.next(pageOf([makeEntry()]));
      response.complete();
      await pending;
      expect(service.loading()).toBe(false);
    });

    it('shows an error and no rows when the request fails', async () => {
      setup();
      mockApollo.query.mockReturnValue(throwError(() => new Error('boom')));
      await service.load();
      expect(service.error()).toBe(UNMATCHED_LOAD_ERROR);
      expect(service.rows()).toEqual([]);
      expect(service.loading()).toBe(false);
    });

    it('clears an earlier error when a later load succeeds', async () => {
      setup();
      mockApollo.query.mockReturnValueOnce(throwError(() => new Error('boom')));
      await service.load();
      mockApollo.query.mockReturnValue(of(pageOf([makeEntry()])));
      await service.load();
      expect(service.error()).toBeNull();
      expect(service.rows()).toHaveLength(1);
    });

    it('treats a response with no data as no entries', async () => {
      setup({ data: null });
      await service.load();
      expect(service.rows()).toEqual([]);
      expect(service.error()).toBeNull();
    });

    it('ignores a slow response that a newer request has replaced', async () => {
      const slow = new Subject<unknown>();
      setup();
      mockApollo.query
        .mockReturnValueOnce(slow)
        .mockReturnValue(of(pageOf([makeEntry({ id: 'new' })])));
      const first = service.load();
      await service.load();
      slow.next(pageOf([makeEntry({ id: 'stale' })]));
      slow.complete();
      await first;
      expect(service.rows().map((r) => r.id)).toEqual(['new']);
      expect(service.loading()).toBe(false);
    });
  });

  describe('filters', () => {
    it('refreshes with the selected year', async () => {
      setup();
      service.setYear('2026');
      await Promise.resolve();
      expect(lastVariables()).toMatchObject({ year: 2026 });
      expect(lastVariables()).not.toHaveProperty('month');
      expect(service.hasFilters()).toBe(true);
    });

    it('refreshes with the selected month as a number', async () => {
      setup();
      service.setMonth('3');
      await Promise.resolve();
      expect(lastVariables()).toMatchObject({ month: 3 });
      expect(lastVariables()).not.toHaveProperty('year');
    });

    it('sends both when both are picked', async () => {
      setup();
      service.setYear('2026');
      service.setMonth('3');
      await Promise.resolve();
      expect(lastVariables()).toMatchObject({ year: 2026, month: 3 });
    });

    it('goes back to the first page when a filter changes', async () => {
      setup();
      service.currentPage.set(4);
      service.setMonth('3');
      await Promise.resolve();
      expect(service.currentPage()).toBe(1);
      expect(lastVariables().page.page).toBe(0);
    });

    it('drops a filter when it is cleared', async () => {
      setup();
      service.setYear('2026');
      service.setYear(null);
      await Promise.resolve();
      expect(lastVariables()).not.toHaveProperty('year');
      expect(service.hasFilters()).toBe(false);
    });

    it('clears both filters and reloads', async () => {
      setup();
      service.setYear('2026');
      service.setMonth('3');
      service.clearFilters();
      await Promise.resolve();
      expect(service.year()).toBe('');
      expect(service.month()).toBe('');
      expect(lastVariables()).toEqual({ page: { page: 0, pageSize: service.pageSize() } });
    });
  });

  describe('pagination', () => {
    beforeEach(() => {
      setup(pageOf([makeEntry()], { totalElements: 45, totalPages: 5, currentPage: 0 }));
    });

    it('requests the zero-based page for the page number', async () => {
      await service.load();
      service.goToPage(3);
      await Promise.resolve();
      expect(lastVariables().page.page).toBe(2);
      expect(service.currentPage()).toBe(3);
    });

    it('moves to the next and the previous page', async () => {
      await service.load();
      service.nextPage();
      expect(service.currentPage()).toBe(2);
      service.prevPage();
      expect(service.currentPage()).toBe(1);
    });

    it('does not go past the last page or before the first', async () => {
      await service.load();
      service.prevPage();
      expect(service.currentPage()).toBe(1);
      service.goToPage(5);
      service.nextPage();
      expect(service.currentPage()).toBe(5);
    });

    it('does not reload for the page already shown', async () => {
      await service.load();
      mockApollo.query.mockClear();
      service.goToPage(1);
      expect(mockApollo.query).not.toHaveBeenCalled();
    });

    it('goes back to the first page when the page size changes', async () => {
      await service.load();
      service.goToPage(3);
      service.setPageSize(20);
      await Promise.resolve();
      expect(service.currentPage()).toBe(1);
      expect(lastVariables().page).toEqual({ page: 0, pageSize: 20 });
    });

    it('reports where the current page ends', async () => {
      await service.load();
      service.currentPage.set(5);
      expect(service.pageRangeEnd()).toBe(45);
    });
  });
});
