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

    it('shows error toast on API failure', async () => {
      mockApollo.query.mockReturnValue(throwError(() => new Error('fail')));
      await service.loadAuditLogs();
      expect(mockToast.error).toHaveBeenCalledWith('Failed to load audit logs.');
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

    it('shows error toast on failure', async () => {
      mockApollo.query.mockReturnValue(throwError(() => new Error('fail')));
      await service.loadByEntityType('PI_PERIOD');
      expect(mockToast.error).toHaveBeenCalledWith('Failed to load audit log entries.');
    });

    it('sets loading to false after failure', async () => {
      mockApollo.query.mockReturnValue(throwError(() => new Error('fail')));
      await service.loadByEntityType('PI_PERIOD');
      expect(service.loading()).toBe(false);
    });
  });

  describe('loadSyncDates()', () => {
    it('sets lastResourceSyncDate from the resource sync entry', async () => {
      mockApollo.query
        .mockReturnValueOnce(
          of({ data: { auditLog: { content: [{ performedAt: '2025-06-01T10:00:00Z' }] } } }),
        )
        .mockReturnValueOnce(of({ data: { auditLog: { content: [] } } }));
      await service.loadSyncDates();
      expect(service.lastResourceSyncDate()).not.toBeNull();
    });

    it('sets lastClockItSyncDate from the clock-it sync entry', async () => {
      mockApollo.query
        .mockReturnValueOnce(of({ data: { auditLog: { content: [] } } }))
        .mockReturnValueOnce(
          of({ data: { auditLog: { content: [{ performedAt: '2025-05-15T08:00:00Z' }] } } }),
        );
      await service.loadSyncDates();
      expect(service.lastClockItSyncDate()).not.toBeNull();
    });

    it('leaves dates as null when content is empty', async () => {
      mockApollo.query
        .mockReturnValueOnce(of({ data: { auditLog: { content: [] } } }))
        .mockReturnValueOnce(of({ data: { auditLog: { content: [] } } }));
      await service.loadSyncDates();
      expect(service.lastResourceSyncDate()).toBeNull();
      expect(service.lastClockItSyncDate()).toBeNull();
    });
  });
});
