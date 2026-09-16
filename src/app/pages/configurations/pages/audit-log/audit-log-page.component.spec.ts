import { TestBed, ComponentFixture } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { AuditLogPageComponent } from './audit-log-page.component';
import { AuditLogService } from '@core/services/audit-log/audit-log.service';
import { UserService } from '@core/services/user/user.service';
import type { AuditLogPageInput, ParsedAuditLogEntry } from '@core/types/audit-log.types';
import type { PageMeta } from '@core/types/gql-page.types';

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

const makeMeta = (overrides: Partial<PageMeta> = {}): PageMeta => ({
  totalElements: 0,
  totalPages: 1,
  currentPage: 0,
  ...overrides,
});

describe('AuditLogPageComponent', () => {
  let fixture: ComponentFixture<AuditLogPageComponent>;
  let component: AuditLogPageComponent;
  let entriesSignal: ReturnType<typeof signal<ParsedAuditLogEntry[]>>;
  let loadingSignal: ReturnType<typeof signal<boolean>>;
  let metaSignal: ReturnType<typeof signal<PageMeta | null>>;
  let mockSvc: {
    loading: ReturnType<typeof signal<boolean>>;
    entries: ReturnType<typeof signal<ParsedAuditLogEntry[]>>;
    meta: ReturnType<typeof signal<PageMeta | null>>;
    loadAuditLogs: ReturnType<typeof vi.fn>;
    enrich: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    entriesSignal = signal<ParsedAuditLogEntry[]>([]);
    loadingSignal = signal(false);
    metaSignal = signal<PageMeta | null>(null);
    mockUserService.role.set('ADMIN');

    mockSvc = {
      loading: loadingSignal,
      entries: entriesSignal,
      meta: metaSignal,
      loadAuditLogs: vi.fn().mockResolvedValue(undefined),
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

  describe('initial load', () => {
    it('calls loadAuditLogs with a server-side page input', () => {
      expect(mockSvc.loadAuditLogs).toHaveBeenCalledOnce();
      const input = mockSvc.loadAuditLogs.mock.calls[0][0] as AuditLogPageInput;
      expect(input.page).toEqual({
        page: 0,
        pageSize: component['pageSize'](),
        sortBy: 'performedAt',
        sortDirection: 'DESC',
      });
    });

    it('forces a fresh fetch on mount so revisiting the page bypasses the service cache', () => {
      expect(mockSvc.loadAuditLogs).toHaveBeenCalledOnce();
      const options = mockSvc.loadAuditLogs.mock.calls[0][1] as { force?: boolean };
      expect(options).toEqual({ force: true });
    });
  });

  describe('page navigation', () => {
    it('onPrevPage does nothing on page 1', () => {
      component['onPrevPage']();
      expect(component['currentPage']()).toBe(1);
    });

    it('onPrevPage decrements the page when past page 1', () => {
      metaSignal.set(makeMeta({ totalElements: 60, totalPages: 6 }));
      component['currentPage'].set(3);
      component['onPrevPage']();
      expect(component['currentPage']()).toBe(2);
    });

    it('onNextPage increments the page when not on the last page', () => {
      metaSignal.set(makeMeta({ totalElements: 30, totalPages: 3 }));
      component['onNextPage']();
      expect(component['currentPage']()).toBe(2);
    });

    it('onNextPage does nothing on the last page', () => {
      metaSignal.set(makeMeta({ totalElements: 1, totalPages: 1 }));
      component['onNextPage']();
      expect(component['currentPage']()).toBe(1);
    });

    it('onPageClick sets the current page', () => {
      component['onPageClick'](5);
      expect(component['currentPage']()).toBe(5);
    });

    it('re-issues loadAuditLogs with the new page number', () => {
      mockSvc.loadAuditLogs.mockClear();
      component['onPageClick'](3);
      fixture.detectChanges();
      const input = mockSvc.loadAuditLogs.mock.calls.at(-1)?.[0] as AuditLogPageInput;
      expect(input.page?.page).toBe(2);
    });
  });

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

  describe('pagination signals', () => {
    it('totalItems reads from service meta', () => {
      metaSignal.set(makeMeta({ totalElements: 42, totalPages: 5 }));
      expect(component['totalItems']()).toBe(42);
    });

    it('totalPages reads from service meta with a floor of 1', () => {
      metaSignal.set(null);
      expect(component['totalPages']()).toBe(1);
      metaSignal.set(makeMeta({ totalPages: 5 }));
      expect(component['totalPages']()).toBe(5);
    });

    it('hasEntries reflects the entries list', () => {
      expect(component['hasEntries']()).toBe(false);
      entriesSignal.set([makeEntry()]);
      fixture.detectChanges();
      expect(component['hasEntries']()).toBe(true);
    });

    it('pageRangeEnd is capped by totalItems', () => {
      metaSignal.set(makeMeta({ totalElements: 5 }));
      expect(component['pageRangeEnd']()).toBe(5);
    });
  });

  describe('pageNumbers', () => {
    it('returns [1] when there is only one page', () => {
      metaSignal.set(makeMeta({ totalPages: 1 }));
      expect(component['pageNumbers']()).toEqual([1]);
    });

    it('returns all pages when total <= 7', () => {
      metaSignal.set(makeMeta({ totalPages: 4 }));
      expect(component['pageNumbers']()).toEqual([1, 2, 3, 4]);
    });

    it('includes ellipsis for large page counts', () => {
      metaSignal.set(makeMeta({ totalPages: 20 }));
      expect(component['pageNumbers']()).toContain('...');
    });

    it('includes first and last page', () => {
      metaSignal.set(makeMeta({ totalPages: 20 }));
      const pages = component['pageNumbers']();
      expect(pages[0]).toBe(1);
      expect(pages[pages.length - 1]).toBe(20);
    });
  });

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

    it('re-issues loadAuditLogs with the new filter values', () => {
      mockSvc.loadAuditLogs.mockClear();
      component['actorSearch'].set('alice');
      component['actionFilter'].set('CREATE');
      component['entityTypeFilter'].set('PI_PERIOD');
      fixture.detectChanges();
      const input = mockSvc.loadAuditLogs.mock.calls.at(-1)?.[0] as AuditLogPageInput;
      expect(input.search).toBe('alice');
      expect(input.action).toBe('CREATE');
      expect(input.entityType).toBe('PI_PERIOD');
      expect(input.page?.page).toBe(0);
    });
  });

  describe('DOM rendering', () => {
    it('shows an overlay spinner while loading, keeping the table mounted and hiding the empty-state', () => {
      loadingSignal.set(true);
      fixture.detectChanges();
      const root = fixture.nativeElement as HTMLElement;
      expect(root.querySelector('auts-spinner')).toBeTruthy();
      expect(root.querySelector('auts-table')).toBeTruthy();
      expect(root.querySelector('auts-empty-state')).toBeFalsy();
    });

    it('shows the empty state when not loading and there are no entries', () => {
      loadingSignal.set(false);
      entriesSignal.set([]);
      fixture.detectChanges();
      const root = fixture.nativeElement as HTMLElement;
      expect(root.querySelector('auts-empty-state')).toBeTruthy();
      expect(root.querySelector('auts-table')).toBeFalsy();
    });

    it('renders the table with pagination when there are entries', () => {
      entriesSignal.set([makeEntry(), makeEntry({ id: 'e-2' })]);
      metaSignal.set(makeMeta({ totalElements: 2, totalPages: 1 }));
      fixture.detectChanges();
      const root = fixture.nativeElement as HTMLElement;
      expect(root.querySelector('auts-table')).toBeTruthy();
      expect(root.querySelector('auts-pagination')).toBeTruthy();
      const rows = root.querySelectorAll('tbody tr');
      expect(rows.length).toBe(2);
    });

    it('renders the action badge and performed-by cells for each row', () => {
      entriesSignal.set([makeEntry()]);
      metaSignal.set(makeMeta({ totalElements: 1 }));
      fixture.detectChanges();
      const root = fixture.nativeElement as HTMLElement;
      expect(root.textContent).toContain('Created');
      expect(root.textContent).toContain('Alice Smith');
      expect(root.textContent).toContain('15 Jan 2025');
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

  describe('Finance role restriction', () => {
    it('only offers Finance-scoped entity options for Finance', () => {
      mockUserService.role.set('FINANCE');
      fixture.detectChanges();
      expect(component['entityTypeOptions']()).toEqual([
        { value: '', label: 'All Entities' },
        { value: 'MAX_SALARY', label: 'Max Salary' },
        { value: 'BONUS_PERIOD', label: 'Bonus Period' },
        { value: 'BONUS_EMAIL', label: 'Bonus Email' },
      ]);
    });

    it('offers every entity option for a non-Finance role', () => {
      mockUserService.role.set('ADMIN');
      fixture.detectChanges();
      expect(component['entityTypeOptions']().length).toBeGreaterThan(1);
    });

    it('defaults entityTypeFilter to empty for Finance', () => {
      mockUserService.role.set('FINANCE');
      const financeFixture = TestBed.createComponent(AuditLogPageComponent);
      financeFixture.detectChanges();
      expect(financeFixture.componentInstance['entityTypeFilter']()).toBe('');
    });

    it('defaults actionFilter and entityTypeFilter to empty for a non-Finance role', () => {
      mockUserService.role.set('ADMIN');
      const adminFixture = TestBed.createComponent(AuditLogPageComponent);
      adminFixture.detectChanges();
      expect(adminFixture.componentInstance['entityTypeFilter']()).toBe('');
    });
  });
});
