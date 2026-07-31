import { TestBed, ComponentFixture } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { AuditLogPageComponent } from './audit-log-page.component';
import { AuditLogService } from '@core/services/audit-log/audit-log.service';
import { UserService } from '@core/services/user/user.service';
import type { ParsedAuditLogEntry } from '@core/types/audit-log.types';

const mockUserService = { role: signal('ADMIN') };

const makeEntry = (overrides: Partial<ParsedAuditLogEntry> = {}): ParsedAuditLogEntry => ({
  id: 'e-1',
  action: 'CREATE',
  entityType: 'PI_PERIOD',
  entityId: 'pi-1',
  performedAt: '2025-01-15T10:00:00Z',
  beforeState: null,
  afterState: null,
  stateDiff: null,
  actor: { id: 'u-1', fullName: 'Alice Smith', email: 'alice@example.com', role: 'ADMIN' },
  ...overrides,
});

const makeEnriched = (entry: ParsedAuditLogEntry) => ({
  ...entry,
  badgeClass: 'badge-create',
  actionLabel: 'Created',
  entityTypeLabel: 'PI',
  initials: 'AS',
  actorName: entry.actor?.fullName ?? '—',
  actorEmail: entry.actor?.email ?? '',
  actorRoleLabel: entry.actor?.role ?? '—',
  formattedDate: '15 Jan 2025',
  diffFields: [],
  hasDiff: false,
  diffLabel: 'No field changes recorded for this event.',
});

describe('AuditLogPageComponent', () => {
  let fixture: ComponentFixture<AuditLogPageComponent>;
  let component: AuditLogPageComponent;
  let entriesSignal: ReturnType<typeof signal<ParsedAuditLogEntry[]>>;
  let loadingSignal: ReturnType<typeof signal<boolean>>;
  let mockSvc: {
    loading: ReturnType<typeof signal<boolean>>;
    entries: ReturnType<typeof signal<ParsedAuditLogEntry[]>>;
    loadAuditLogs: ReturnType<typeof vi.fn>;
    matchesFilters: ReturnType<typeof vi.fn>;
    enrich: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    entriesSignal = signal<ParsedAuditLogEntry[]>([]);
    loadingSignal = signal(false);
    mockUserService.role.set('ADMIN');

    mockSvc = {
      loading: loadingSignal,
      entries: entriesSignal,
      loadAuditLogs: vi.fn().mockResolvedValue(undefined),
      matchesFilters: vi.fn().mockReturnValue(true),
      enrich: vi.fn().mockImplementation((e: ParsedAuditLogEntry) => makeEnriched(e)),
    };

    await TestBed.configureTestingModule({
      imports: [AuditLogPageComponent],
      providers: [
        provideRouter([]),
        { provide: AuditLogService, useValue: mockSvc },
        { provide: UserService, useValue: mockUserService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AuditLogPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  // ── ngOnInit ────────────────────────────────────────────────────────────────

  it('calls loadAuditLogs on init', () => {
    expect(mockSvc.loadAuditLogs).toHaveBeenCalledOnce();
  });

  it('passes AUDIT_LOG_LOAD_SIZE to loadAuditLogs', () => {
    const [page, pageSize] = mockSvc.loadAuditLogs.mock.calls[0];
    expect(page).toBe(0);
    expect(typeof pageSize).toBe('number');
    expect(pageSize).toBeGreaterThan(0);
  });

  // ── onPrevPage / onNextPage / onPageClick ───────────────────────────────────

  describe('page navigation', () => {
    it('onPrevPage does nothing on page 1', () => {
      component['onPrevPage']();
      expect(component['currentPage']()).toBe(1);
    });

    it('onPrevPage decrements the page when past page 1', () => {
      component['currentPage'].set(3);
      entriesSignal.set(Array.from({ length: 60 }, (_, i) => makeEntry({ id: `e-${i}` })));
      fixture.detectChanges();
      component['onPrevPage']();
      expect(component['currentPage']()).toBe(2);
    });

    it('onNextPage increments the page when not on the last page', () => {
      entriesSignal.set(Array.from({ length: 30 }, (_, i) => makeEntry({ id: `e-${i}` })));
      fixture.detectChanges();
      component['onNextPage']();
      expect(component['currentPage']()).toBe(2);
    });

    it('onNextPage does nothing on the last page', () => {
      entriesSignal.set([makeEntry()]);
      fixture.detectChanges();
      component['onNextPage']();
      expect(component['currentPage']()).toBe(1);
    });

    it('onPageClick sets the current page', () => {
      component['onPageClick'](5);
      expect(component['currentPage']()).toBe(5);
    });
  });

  // ── toggleRow ───────────────────────────────────────────────────────────────

  describe('toggleRow()', () => {
    it('expands a row by id', () => {
      component['toggleRow']('e-1');
      expect(component['expandedId']()).toBe('e-1');
    });

    it('collapses a row when toggled twice', () => {
      component['toggleRow']('e-1');
      component['toggleRow']('e-1');
      expect(component['expandedId']()).toBeNull();
    });

    it('switches expanded row to a new id', () => {
      component['toggleRow']('e-1');
      component['toggleRow']('e-2');
      expect(component['expandedId']()).toBe('e-2');
    });
  });

  // ── totalItems / hasEntries ──────────────────────────────────────────────────

  describe('totalItems and hasEntries', () => {
    it('totalItems is 0 when there are no entries', () => {
      mockSvc.matchesFilters.mockReturnValue(true);
      expect(component['totalItems']()).toBe(0);
    });

    it('hasEntries is false when entries list is empty', () => {
      expect(component['hasEntries']()).toBe(false);
    });

    it('hasEntries is true when entries exist', () => {
      entriesSignal.set([makeEntry()]);
      fixture.detectChanges();
      expect(component['hasEntries']()).toBe(true);
    });

    it('totalItems reflects filtered count', () => {
      entriesSignal.set([makeEntry(), makeEntry({ id: 'e-2' })]);
      mockSvc.matchesFilters.mockReturnValueOnce(true).mockReturnValueOnce(false);
      expect(component['totalItems']()).toBe(1);
    });
  });

  // ── paginatedEntries ────────────────────────────────────────────────────────

  describe('paginatedEntries', () => {
    it('calls enrich for each entry on the current page', () => {
      entriesSignal.set([makeEntry(), makeEntry({ id: 'e-2' })]);
      fixture.detectChanges();
      const paginated = component['paginatedEntries']();
      expect(paginated).toHaveLength(2);
      expect(mockSvc.enrich).toHaveBeenCalled();
    });

    it('paginates to the second page correctly', () => {
      const entries = Array.from({ length: 25 }, (_, i) => makeEntry({ id: `e-${i}` }));
      entriesSignal.set(entries);
      fixture.detectChanges();
      component['currentPage'].set(2);
      const paginated = component['paginatedEntries']();
      expect(paginated.length).toBeGreaterThan(0);
      expect(paginated.length).toBeLessThanOrEqual(component['pageSize']);
    });
  });

  // ── pageNumbers ─────────────────────────────────────────────────────────────

  describe('pageNumbers', () => {
    it('returns all pages when total <= 7', () => {
      entriesSignal.set(Array.from({ length: 35 }, (_, i) => makeEntry({ id: `e-${i}` })));
      fixture.detectChanges();
      const pages = component['pageNumbers']();
      expect(Array.isArray(pages)).toBe(true);
      expect(pages.every((p) => typeof p === 'number')).toBe(true);
    });

    it('includes ellipsis for large page counts', () => {
      entriesSignal.set(Array.from({ length: 200 }, (_, i) => makeEntry({ id: `e-${i}` })));
      fixture.detectChanges();
      const pages = component['pageNumbers']();
      expect(pages).toContain('...');
    });

    it('includes first and last page', () => {
      entriesSignal.set(Array.from({ length: 200 }, (_, i) => makeEntry({ id: `e-${i}` })));
      fixture.detectChanges();
      const pages = component['pageNumbers']();
      expect(pages[0]).toBe(1);
      expect(pages[pages.length - 1]).toBe(component['totalPages']());
    });

    it('shows ellipsis before current page when deep in the list', () => {
      entriesSignal.set(Array.from({ length: 200 }, (_, i) => makeEntry({ id: `e-${i}` })));
      fixture.detectChanges();
      component['currentPage'].set(10);
      const pages = component['pageNumbers']();
      expect(pages.indexOf('...')).toBeGreaterThan(0);
    });

    it('returns [1] when there is only one total page', () => {
      entriesSignal.set([makeEntry()]);
      fixture.detectChanges();
      expect(component['pageNumbers']()).toEqual([1]);
    });
  });

  // ── filter effect resets page ────────────────────────────────────────────────

  describe('filter change effect', () => {
    it('resets currentPage to 1 when actorSearch changes', () => {
      component['currentPage'].set(3);
      component['actorSearch'].set('alice');
      fixture.detectChanges();
      expect(component['currentPage']()).toBe(1);
    });

    it('resets expandedId to null when actionFilter changes', () => {
      component['toggleRow']('e-1');
      component['actionFilter'].set('CREATE');
      fixture.detectChanges();
      expect(component['expandedId']()).toBeNull();
    });
  });

  // ── totalPages / pageRangeEnd ────────────────────────────────────────────────

  describe('totalPages and pageRangeEnd', () => {
    it('totalPages is at least 1 when there are no entries', () => {
      expect(component['totalPages']()).toBe(1);
    });

    it('totalPages reflects the entry count divided by pageSize', () => {
      const pageSize = component['pageSize'];
      entriesSignal.set(
        Array.from({ length: pageSize * 3 }, (_, i) => makeEntry({ id: `e-${i}` })),
      );
      fixture.detectChanges();
      expect(component['totalPages']()).toBe(3);
    });

    it('pageRangeEnd is 0 when there are no entries', () => {
      expect(component['pageRangeEnd']()).toBe(0);
    });

    it('pageRangeEnd does not exceed totalItems', () => {
      entriesSignal.set(Array.from({ length: 5 }, (_, i) => makeEntry({ id: `e-${i}` })));
      fixture.detectChanges();
      expect(component['pageRangeEnd']()).toBe(5);
    });
  });

  // ── DOM rendering: real template branches ───────────────────────────────────

  describe('DOM rendering', () => {
    it('shows the loading spinner and hides table/empty-state while loading', () => {
      loadingSignal.set(true);
      fixture.detectChanges();
      const root = fixture.nativeElement as HTMLElement;
      expect(root.querySelector('auts-spinner')).toBeTruthy();
      expect(root.querySelector('[role="status"]')).toBeTruthy();
      expect(root.querySelector('auts-table')).toBeFalsy();
      expect(root.querySelector('auts-empty-state')).toBeFalsy();
    });

    it('shows the empty state when not loading and there are no matching entries', () => {
      loadingSignal.set(false);
      entriesSignal.set([]);
      fixture.detectChanges();
      const root = fixture.nativeElement as HTMLElement;
      const emptyState = root.querySelector('auts-empty-state');
      expect(emptyState).toBeTruthy();
      expect(root.querySelector('auts-table')).toBeFalsy();
      expect(root.querySelector('auts-spinner')).toBeFalsy();
    });

    it('renders the table with pagination when there are matching entries', () => {
      entriesSignal.set([makeEntry(), makeEntry({ id: 'e-2' })]);
      fixture.detectChanges();
      const root = fixture.nativeElement as HTMLElement;
      expect(root.querySelector('auts-table')).toBeTruthy();
      expect(root.querySelector('auts-pagination')).toBeTruthy();
      expect(root.querySelector('auts-empty-state')).toBeFalsy();
      expect(root.querySelector('auts-spinner')).toBeFalsy();
      const rows = root.querySelectorAll('tbody tr');
      expect(rows.length).toBe(2);
    });

    it('renders the action badge and performed-by cells for each row', () => {
      entriesSignal.set([makeEntry()]);
      fixture.detectChanges();
      const root = fixture.nativeElement as HTMLElement;
      expect(root.textContent).toContain('Created');
      expect(root.textContent).toContain('Alice Smith');
      expect(root.textContent).toContain('15 Jan 2025');
    });

    it('renders the Role column after the Performed By column', () => {
      entriesSignal.set([makeEntry()]);
      fixture.detectChanges();
      const root = fixture.nativeElement as HTMLElement;
      const headers = Array.from(root.querySelectorAll('thead th')).map((th) =>
        th.textContent?.trim(),
      );
      expect(headers.indexOf('Role')).toBe(headers.indexOf('Performed By') + 1);
      expect(root.textContent).toContain('ADMIN');
    });

    it('expands a row to show the diff panel with no diff message when hasDiff is false', () => {
      entriesSignal.set([makeEntry()]);
      fixture.detectChanges();
      const root = fixture.nativeElement as HTMLElement;
      const row = root.querySelector('tbody tr') as HTMLElement;
      row.click();
      fixture.detectChanges();
      expect(root.textContent).toContain('No field changes recorded for this event.');
    });

    it('expands a row to show diff fields when hasDiff is true', () => {
      mockSvc.enrich.mockImplementation((e: ParsedAuditLogEntry) => ({
        ...makeEnriched(e),
        hasDiff: true,
        diffLabel: 'Fields changed',
        diffFields: [{ key: 'status', before: 'OPEN', after: 'CLOSED' }],
      }));
      entriesSignal.set([makeEntry()]);
      fixture.detectChanges();
      const root = fixture.nativeElement as HTMLElement;
      const row = root.querySelector('tbody tr') as HTMLElement;
      row.click();
      fixture.detectChanges();
      expect(root.textContent).toContain('Fields changed');
      expect(root.textContent).toContain('status');
      expect(root.textContent).toContain('OPEN');
      expect(root.textContent).toContain('CLOSED');
    });

    it('collapses the expanded row diff panel when clicked again', () => {
      entriesSignal.set([makeEntry()]);
      fixture.detectChanges();
      const root = fixture.nativeElement as HTMLElement;
      const row = root.querySelector('tbody tr') as HTMLElement;
      row.click();
      fixture.detectChanges();
      expect(root.textContent).toContain('No field changes recorded for this event.');
      row.click();
      fixture.detectChanges();
      expect(root.textContent).not.toContain('No field changes recorded for this event.');
    });

    it('renders filter toolbar controls', () => {
      const root = fixture.nativeElement as HTMLElement;
      expect(root.querySelector('#audit-log-search')).toBeTruthy();
      expect(root.querySelector('auts-dropdown-filter')).toBeTruthy();
      expect(root.querySelector('auts-date-picker')).toBeTruthy();
    });

    it('updates actorSearch when the search bar emits searchChange', async () => {
      vi.useFakeTimers();
      try {
        const root = fixture.nativeElement as HTMLElement;
        const input = root.querySelector('#audit-log-search') as HTMLInputElement;
        input.value = 'bob';
        input.dispatchEvent(new Event('input'));
        vi.advanceTimersByTime(300);
        fixture.detectChanges();
        expect(component['actorSearch']()).toBe('bob');
      } finally {
        vi.useRealTimers();
      }
    });
  });

  // ── Finance role restriction ─────────────────────────────────────────────────

  describe('Finance role restriction', () => {
    it('only offers the Max Salary entity option for Finance', () => {
      mockUserService.role.set('FINANCE');
      fixture.detectChanges();
      expect(component['entityTypeOptions']()).toEqual([
        { value: 'MAX_SALARY', label: 'Max Salary' },
      ]);
    });

    it('offers every entity option for a non-Finance role', () => {
      mockUserService.role.set('ADMIN');
      fixture.detectChanges();
      expect(component['entityTypeOptions']().length).toBeGreaterThan(1);
    });

    it('only offers the Approve action option for Finance', () => {
      mockUserService.role.set('FINANCE');
      fixture.detectChanges();
      expect(component['actionOptions']()).toEqual([{ value: 'APPROVE', label: 'Approve' }]);
    });

    it('offers every action option for a non-Finance role', () => {
      mockUserService.role.set('ADMIN');
      fixture.detectChanges();
      expect(component['actionOptions']().length).toBeGreaterThan(1);
    });

    it('defaults actionFilter to APPROVE and entityTypeFilter to MAX_SALARY for Finance', () => {
      mockUserService.role.set('FINANCE');
      const financeFixture = TestBed.createComponent(AuditLogPageComponent);
      financeFixture.detectChanges();
      expect(financeFixture.componentInstance['actionFilter']()).toBe('APPROVE');
      expect(financeFixture.componentInstance['entityTypeFilter']()).toBe('MAX_SALARY');
    });

    it('defaults actionFilter and entityTypeFilter to empty for a non-Finance role', () => {
      mockUserService.role.set('ADMIN');
      const adminFixture = TestBed.createComponent(AuditLogPageComponent);
      adminFixture.detectChanges();
      expect(adminFixture.componentInstance['actionFilter']()).toBe('');
      expect(adminFixture.componentInstance['entityTypeFilter']()).toBe('');
    });

    it('restricts totalItems to Max Salary entries for Finance', () => {
      mockUserService.role.set('FINANCE');
      entriesSignal.set([
        makeEntry({ id: 'e-1', entityType: 'MAX_SALARY' }),
        makeEntry({ id: 'e-2', entityType: 'PI_PERIOD' }),
      ]);
      fixture.detectChanges();
      expect(component['totalItems']()).toBe(1);
    });

    it('does not restrict entries by entity type for a non-Finance role', () => {
      mockUserService.role.set('ADMIN');
      entriesSignal.set([
        makeEntry({ id: 'e-1', entityType: 'MAX_SALARY' }),
        makeEntry({ id: 'e-2', entityType: 'PI_PERIOD' }),
      ]);
      fixture.detectChanges();
      expect(component['totalItems']()).toBe(2);
    });
  });
});
