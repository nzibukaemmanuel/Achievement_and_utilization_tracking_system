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
      await service.loadAuditLogs({});
      await flush();
      expect(service.entries()).toHaveLength(1);
    });

    it('sets loading to false after success', async () => {
      mockApollo.query.mockReturnValue(makeQueryResult());
      await service.loadAuditLogs({});
      expect(service.loading()).toBe(false);
    });

    it('parses JSON string fields in entries', async () => {
      const entry = makeEntry({
        beforeState: '{"key":"before"}',
        afterState: '{"key":"after"}',
        stateDiff: '{"key":"diff"}',
      });
      mockApollo.query.mockReturnValue(makeQueryResult([entry]));
      await service.loadAuditLogs({});
      await flush();
      const parsed = service.entries()[0];
      expect(parsed.beforeState).toEqual({ key: 'before' });
      expect(parsed.afterState).toEqual({ key: 'after' });
      expect(parsed.stateDiff).toEqual({ key: 'diff' });
    });

    it('keeps null when state fields are null', async () => {
      mockApollo.query.mockReturnValue(makeQueryResult([makeEntry()]));
      await service.loadAuditLogs({});
      await flush();
      const parsed = service.entries()[0];
      expect(parsed.beforeState).toBeNull();
      expect(parsed.afterState).toBeNull();
      expect(parsed.stateDiff).toBeNull();
    });

    it('sets loading to false after failure', async () => {
      mockApollo.query.mockReturnValue(throwError(() => new Error('fail')));
      await expect(service.loadAuditLogs({})).rejects.toThrow('fail');
      expect(service.loading()).toBe(false);
    });

    it('updates meta from the API response', async () => {
      const meta = { totalElements: 5, totalPages: 1, currentPage: 0 };
      mockApollo.query.mockReturnValue(of({ data: { auditLogs: { content: [], meta } } }));
      await service.loadAuditLogs({});
      expect(service.meta()).toEqual(meta);
    });

    it('does not refetch when called again with an identical input', async () => {
      const input = { search: 'alice', page: { page: 0, pageSize: 10 } };
      mockApollo.query.mockReturnValue(makeQueryResult());
      await service.loadAuditLogs(input);
      await flush();
      mockApollo.query.mockClear();

      await service.loadAuditLogs({ ...input });

      expect(mockApollo.query).not.toHaveBeenCalled();
    });

    it('refetches when called with a different input', async () => {
      mockApollo.query.mockReturnValue(makeQueryResult());
      await service.loadAuditLogs({ search: 'alice' });
      await flush();
      mockApollo.query.mockClear();

      await service.loadAuditLogs({ search: 'bob' });

      expect(mockApollo.query).toHaveBeenCalledOnce();
    });

    it('refetches an identical input when force is true', async () => {
      const input = { search: 'alice' };
      mockApollo.query.mockReturnValue(makeQueryResult());
      await service.loadAuditLogs(input);
      await flush();
      mockApollo.query.mockClear();

      await service.loadAuditLogs({ ...input }, { force: true });

      expect(mockApollo.query).toHaveBeenCalledOnce();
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
      await expect(service.loadByEntityType('PI_PERIOD')).rejects.toThrow('fail');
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

  describe('refresh()', () => {
    it('re-issues the last loadAuditLogs input', async () => {
      const input = { search: 'alice', page: { page: 0, pageSize: 10 } };
      await service.loadAuditLogs(input);
      await flush();
      mockApollo.query.mockClear();
      mockApollo.query.mockReturnValue(makeQueryResult());
      await service.refresh();
      expect(mockApollo.query).toHaveBeenCalledWith(
        expect.objectContaining({ variables: { input } }),
      );
    });

    it('does nothing when no prior load has occurred', async () => {
      mockApollo.query.mockClear();
      await service.refresh();
      expect(mockApollo.query).not.toHaveBeenCalled();
    });
  });

  describe('formatAuditValue()', () => {
    it('returns "—" for null', () => {
      expect(service.formatAuditValue(null)).toEqual(['—']);
    });

    it('returns "—" for undefined', () => {
      expect(service.formatAuditValue(undefined)).toEqual(['—']);
    });

    it('formats an empty array as "[ ]"', () => {
      expect(service.formatAuditValue([])).toEqual(['[ ]']);
    });

    it('formats a non-empty array as one line per element', () => {
      expect(service.formatAuditValue([1, 2, 3])).toEqual(['1', '2', '3']);
    });

    it('formats an object as a single-element JSON line', () => {
      expect(service.formatAuditValue({ key: 'val' })).toEqual(['{"key":"val"}']);
    });

    it('formats primitives as single-element string lines', () => {
      expect(service.formatAuditValue(42)).toEqual(['42']);
      expect(service.formatAuditValue(true)).toEqual(['true']);
      expect(service.formatAuditValue('hello')).toEqual(['hello']);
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
      expect(enriched.diffFields[0]).toEqual({
        key: 'Name',
        before: ['old'],
        after: ['new'],
        beforeLong: false,
        afterLong: false,
      });
      expect(enriched.hasDiff).toBe(true);
      expect(enriched.diffLabel).toBe('1 field changed');
    });

    it('maps an array-valued field to one diff line per element', () => {
      const entry = {
        ...makeEntry(),
        stateDiff: {
          errors: { before: [], after: ['employee[1]: duplicate email', 'assignment[2]: skipped'] },
        },
      } as never;
      const enriched = service.enrich(entry);
      expect(enriched.diffFields[0].after).toEqual([
        'employee[1]: duplicate email',
        'assignment[2]: skipped',
      ]);
    });
  });
});
