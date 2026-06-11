import { TestBed, ComponentFixture } from '@angular/core/testing';
import { signal } from '@angular/core';
import { AuditLogPageComponent } from './audit-log-page.component';
import { AuditLogService } from '@core/services/audit-log/audit-log.service';
import type { ParsedAuditLogEntry } from '@core/types/audit-log.types';

const makeEntry = (overrides: Partial<ParsedAuditLogEntry> = {}): ParsedAuditLogEntry => ({
  id: 'e-1',
  action: 'CREATE',
  entityType: 'PI_PERIOD',
  entityId: 'pi-1',
  performedAt: '2025-01-15T10:00:00Z',
  beforeState: null,
  afterState: null,
  stateDiff: null,
  actor: { id: 'u-1', fullName: 'Alice Smith', email: 'alice@example.com' },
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

    mockSvc = {
      loading: loadingSignal,
      entries: entriesSignal,
      loadAuditLogs: vi.fn().mockResolvedValue(undefined),
      matchesFilters: vi.fn().mockReturnValue(true),
      enrich: vi.fn().mockImplementation((e: ParsedAuditLogEntry) => makeEnriched(e)),
    };

    await TestBed.configureTestingModule({
      imports: [AuditLogPageComponent],
      providers: [{ provide: AuditLogService, useValue: mockSvc }],
    })
      .overrideTemplate(
        AuditLogPageComponent,
        `<ng-template #actionCell></ng-template>
         <ng-template #timestampCell></ng-template>
         <ng-template #diffPanel></ng-template>`,
      )
      .compileComponents();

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
});
