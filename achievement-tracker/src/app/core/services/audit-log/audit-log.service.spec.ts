import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { AuditLogService } from './audit-log.service';
import { ToastService } from '@core/services/toast/toast.service';

const flush = async () => {
  await Promise.resolve();
  await Promise.resolve();
};

const makeEntry = (overrides: Partial<Record<string, unknown>> = {}) => ({
  id: 'e1',
  action: 'CREATE',
  entityType: 'PI',
  entityId: 'pi-1',
  performedBy: 'user@example.com',
  performedAt: '2025-01-01T00:00:00Z',
  beforeState: null,
  afterState: null,
  stateDiff: null,
  ...overrides,
});

const DEFAULT_META = { totalElements: 0, totalPages: 1, currentPage: 0 };

const makeQueryResult = (content: unknown[] = [], meta = DEFAULT_META) =>
  of({ data: { auditLogs: { content, meta } } });

const makeEntityQueryResult = (content: unknown[] = []) =>
  of({
    data: { auditLog: { content, meta: { totalElements: 0, totalPages: 1, currentPage: 0 } } },
  });

describe('AuditLogService', () => {
  let service: AuditLogService;
  let mockApollo: { query: ReturnType<typeof vi.fn>; mutate: ReturnType<typeof vi.fn> };
  let mockToast: { error: ReturnType<typeof vi.fn>; success: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    mockApollo = { query: vi.fn().mockReturnValue(makeQueryResult()), mutate: vi.fn() };
    mockToast = { error: vi.fn(), success: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        AuditLogService,
        { provide: Apollo, useValue: mockApollo },
        { provide: ToastService, useValue: mockToast },
      ],
    });
    service = TestBed.inject(AuditLogService);
  });

  afterEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('starts with empty entries and not loading', () => {
    expect(service.entries()).toHaveLength(0);
    expect(service.loading()).toBe(false);
  });

  describe('loadAuditLogs()', () => {
    it('populates entries from the API response', async () => {
      mockApollo.query.mockReturnValue(makeQueryResult([makeEntry()]));
      await service.loadAuditLogs();
      await flush();
      expect(service.entries()).toHaveLength(1);
    });

    it('sets loading to false after success', async () => {
      mockApollo.query.mockReturnValue(makeQueryResult());
      await service.loadAuditLogs();
      expect(service.loading()).toBe(false);
    });

    it('parses JSON string fields in entries', async () => {
      const entry = makeEntry({
        beforeState: '{"key":"before"}',
        afterState: '{"key":"after"}',
        stateDiff: '{"key":"diff"}',
      });
      mockApollo.query.mockReturnValue(makeQueryResult([entry]));
      await service.loadAuditLogs();
      await flush();
      const parsed = service.entries()[0];
      expect(parsed.beforeState).toEqual({ key: 'before' });
      expect(parsed.afterState).toEqual({ key: 'after' });
      expect(parsed.stateDiff).toEqual({ key: 'diff' });
    });

    it('keeps null when state fields are null', async () => {
      mockApollo.query.mockReturnValue(makeQueryResult([makeEntry()]));
      await service.loadAuditLogs();
      await flush();
      const parsed = service.entries()[0];
      expect(parsed.beforeState).toBeNull();
      expect(parsed.afterState).toBeNull();
      expect(parsed.stateDiff).toBeNull();
    });

    it('sets loading to false after failure', async () => {
      mockApollo.query.mockReturnValue(throwError(() => new Error('fail')));
      await service.loadAuditLogs();
      expect(service.loading()).toBe(false);
    });

    it('updates meta from the API response', async () => {
      const meta = { totalElements: 5, totalPages: 1, currentPage: 0 };
      mockApollo.query.mockReturnValue(of({ data: { auditLogs: { content: [], meta } } }));
      await service.loadAuditLogs();
      expect(service.meta()).toEqual(meta);
    });
  });

  describe('loadByEntityType()', () => {
    it('populates entries for the given entity type', async () => {
      mockApollo.query.mockReturnValue(makeEntityQueryResult([makeEntry({ entityType: 'PI' })]));
      await service.loadByEntityType('PI_PERIOD');
      await flush();
      expect(service.entries()).toHaveLength(1);
    });

    it('sets loading to false after failure', async () => {
      mockApollo.query.mockReturnValue(throwError(() => new Error('fail')));
      await service.loadByEntityType('PI_PERIOD');
      expect(service.loading()).toBe(false);
    });
  });

  describe('loadSyncDates()', () => {
    const makeLastSyncResult = (performedAt: string | null) =>
      of({
        data: {
          lastSync: performedAt
            ? { id: '1', performedAt, afterState: null, stateDiff: null, actor: null }
            : null,
        },
      });

    it('sets lastResourceSyncDate from the resource sync entry', async () => {
      mockApollo.query
        .mockReturnValueOnce(makeLastSyncResult('2025-06-01T10:00:00Z'))
        .mockReturnValueOnce(makeLastSyncResult(null))
        .mockReturnValueOnce(makeLastSyncResult(null));
      await service.loadSyncDates();
      expect(service.syncState().lastResourceSyncDate).not.toBeNull();
    });

    it('sets lastClockItSyncDate from the clock-it sync entry', async () => {
      mockApollo.query
        .mockReturnValueOnce(makeLastSyncResult(null))
        .mockReturnValueOnce(makeLastSyncResult('2025-05-15T08:00:00Z'))
        .mockReturnValueOnce(makeLastSyncResult(null));
      await service.loadSyncDates();
      expect(service.syncState().lastClockItSyncDate).not.toBeNull();
    });

    it('sets lastSonarSyncDate from the sonar sync entry', async () => {
      mockApollo.query
        .mockReturnValueOnce(makeLastSyncResult(null))
        .mockReturnValueOnce(makeLastSyncResult(null))
        .mockReturnValueOnce(makeLastSyncResult('2025-04-10T06:00:00Z'));
      await service.loadSyncDates();
      expect(service.syncState().lastSonarSyncDate).not.toBeNull();
    });

    it('leaves dates as null when all sync entries are absent', async () => {
      mockApollo.query
        .mockReturnValueOnce(makeLastSyncResult(null))
        .mockReturnValueOnce(makeLastSyncResult(null))
        .mockReturnValueOnce(makeLastSyncResult(null));
      await service.loadSyncDates();
      expect(service.syncState().lastResourceSyncDate).toBeNull();
      expect(service.syncState().lastClockItSyncDate).toBeNull();
      expect(service.syncState().lastSonarSyncDate).toBeNull();
    });
  });

  describe('matchesDateRange()', () => {
    it('returns true when no range given', () => {
      expect(service.matchesDateRange('2025-01-15T10:00:00Z', null, null)).toBe(true);
    });

    it('returns false when entry is before the from date', () => {
      expect(service.matchesDateRange('2025-01-01T00:00:00Z', new Date('2025-06-01'), null)).toBe(
        false,
      );
    });

    it('returns true when entry falls within the range', () => {
      expect(
        service.matchesDateRange(
          '2025-06-15T00:00:00Z',
          new Date('2025-06-01'),
          new Date('2025-06-30'),
        ),
      ).toBe(true);
    });

    it('returns false when entry is after the to date end-of-day', () => {
      expect(service.matchesDateRange('2025-07-01T00:00:01Z', null, new Date('2025-06-30'))).toBe(
        false,
      );
    });
  });

  describe('matchesFilters()', () => {
    const entry = {
      ...makeEntry(),
      actor: { fullName: 'Alice Smith', email: 'alice@example.com' },
    } as ReturnType<typeof makeEntry> & { actor: { fullName: string; email: string } };

    it('returns true when no filters are applied', () => {
      expect(service.matchesFilters(entry as never, '', '', '', null, null)).toBe(true);
    });

    it('filters by actor name (case-insensitive)', () => {
      expect(service.matchesFilters(entry as never, 'alice', '', '', null, null)).toBe(true);
      expect(service.matchesFilters(entry as never, 'bob', '', '', null, null)).toBe(false);
    });

    it('filters by actor email', () => {
      expect(service.matchesFilters(entry as never, 'alice@example.com', '', '', null, null)).toBe(
        true,
      );
    });

    it('filters by action', () => {
      expect(service.matchesFilters(entry as never, '', 'CREATE', '', null, null)).toBe(true);
      expect(service.matchesFilters(entry as never, '', 'DELETE', '', null, null)).toBe(false);
    });

    it('filters by entityType', () => {
      expect(service.matchesFilters(entry as never, '', '', 'PI_PERIOD', null, null)).toBe(false);
      expect(service.matchesFilters(entry as never, '', '', '', null, null)).toBe(true);
    });
  });

  describe('formatAuditValue()', () => {
    it('returns "—" for null', () => {
      expect(service.formatAuditValue(null)).toBe('—');
    });

    it('returns "—" for undefined', () => {
      expect(service.formatAuditValue(undefined)).toBe('—');
    });

    it('formats an empty array as "[ ]"', () => {
      expect(service.formatAuditValue([])).toBe('[ ]');
    });

    it('formats a non-empty array as bracketed list', () => {
      expect(service.formatAuditValue([1, 2, 3])).toBe('[1, 2, 3]');
    });

    it('formats an object as JSON', () => {
      expect(service.formatAuditValue({ key: 'val' })).toBe('{"key":"val"}');
    });

    it('formats primitives as strings', () => {
      expect(service.formatAuditValue(42)).toBe('42');
      expect(service.formatAuditValue(true)).toBe('true');
      expect(service.formatAuditValue('hello')).toBe('hello');
    });
  });

  describe('enrich()', () => {
    it('returns enriched entry with actor fields and no diff when stateDiff is null', () => {
      const entry = {
        ...makeEntry(),
        actor: { fullName: 'Bob Jones', email: 'bob@example.com', role: 'ADMIN' },
        stateDiff: null,
      } as never;
      const enriched = service.enrich(entry);
      expect(enriched.actorName).toBe('Bob Jones');
      expect(enriched.actorEmail).toBe('bob@example.com');
      expect(enriched.actorRoleLabel).toBe('Admin');
      expect(enriched.hasDiff).toBe(false);
      expect(enriched.diffFields).toHaveLength(0);
      expect(enriched.diffLabel).toBe('No field changes recorded for this event.');
    });

    it('returns "System" for actorRoleLabel when there is no actor', () => {
      const entry = { ...makeEntry(), actor: null, stateDiff: null } as never;
      const enriched = service.enrich(entry);
      expect(enriched.actorRoleLabel).toBe('System');
    });

    it('maps stateDiff entries to before/after strings', () => {
      const entry = {
        ...makeEntry(),
        stateDiff: { name: { before: 'old', after: 'new' } },
      } as never;
      const enriched = service.enrich(entry);
      expect(enriched.diffFields).toHaveLength(1);
      expect(enriched.diffFields[0]).toEqual({ key: 'Name', before: 'old', after: 'new' });
      expect(enriched.hasDiff).toBe(true);
      expect(enriched.diffLabel).toBe('1 field changed');
    });
  });
});
