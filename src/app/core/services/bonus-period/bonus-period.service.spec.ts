import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { BonusPeriodService } from './bonus-period.service';
import type {
  CreateBonusPeriodInput,
  UpdateBonusPeriodInput,
} from '@core/types/bonus-period.types';
import { JUST_ENDED_BONUS_PERIOD } from '@graphql/queries/bonus-period.queries';

const defaultMeta = { totalElements: 0, totalPages: 1, currentPage: 0 };

const makeGqlBonusPeriod = (
  overrides: Partial<{
    id: string;
    code: string;
    startDate: string;
    endDate: string;
    status: string;
  }> = {},
) => ({
  id: '1',
  code: 'BP-25.1',
  startDate: '2025-01-01',
  endDate: '2025-03-31',
  status: 'UPCOMING' as const,
  createdAt: '2025-01-01',
  updatedAt: '2025-01-01',
  ...overrides,
});

describe('BonusPeriodService', () => {
  let service: BonusPeriodService;
  let mockApollo: { query: ReturnType<typeof vi.fn>; mutate: ReturnType<typeof vi.fn> };

  const setup = (queryData?: unknown) => {
    TestBed.resetTestingModule();
    mockApollo = {
      query: vi
        .fn()
        .mockReturnValue(
          of({ data: queryData ?? { bonusPeriods: { content: [], meta: defaultMeta } } }),
        ),
      mutate: vi.fn().mockReturnValue(of({ data: null })),
    };

    TestBed.configureTestingModule({
      providers: [BonusPeriodService, { provide: Apollo, useValue: mockApollo }],
    });

    service = TestBed.inject(BonusPeriodService);
  };

  afterEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  describe('load()', () => {
    it('populates bonusPeriods signal from GraphQL response', async () => {
      const gqlBonusPeriod = makeGqlBonusPeriod();
      setup({ bonusPeriods: { content: [gqlBonusPeriod], meta: defaultMeta } });

      await service.load();

      expect(service.bonusPeriods()).toHaveLength(1);
      expect(service.bonusPeriods()[0]?.id).toBe('1');
      expect(service.bonusPeriods()[0]?.code).toBe('BP-25.1');
    });

    it('leaves bonusPeriods empty when data is null', async () => {
      setup(null);
      await service.load();
      expect(service.bonusPeriods()).toHaveLength(0);
    });

    it('sets loading to false after successful load', async () => {
      setup();
      await service.load();
      expect(service.loading()).toBe(false);
    });

    it('propagates the error when the query throws', async () => {
      setup();
      mockApollo.query.mockImplementation(() => {
        throw new Error('Network error');
      });

      await expect(service.load()).rejects.toThrow('Network error');
    });

    it('bypasses the Apollo cache so status changes from other pages are picked up', async () => {
      setup();
      await service.load();
      expect(mockApollo.query).toHaveBeenCalledWith(
        expect.objectContaining({ fetchPolicy: 'network-only' }),
      );
    });
  });

  describe('loadIfNeeded()', () => {
    it('does not refetch once an unfiltered load has already completed', async () => {
      setup();
      await service.load();
      mockApollo.query.mockClear();

      service.loadIfNeeded();
      await Promise.resolve();

      expect(mockApollo.query).not.toHaveBeenCalled();
    });

    it('fetches when called before any load has completed', () => {
      setup();
      service.loadIfNeeded();
      expect(mockApollo.query).toHaveBeenCalled();
    });

    it('still fetches after a filtered load, since only unfiltered loads mark it as loaded', async () => {
      setup();
      await service.load({ status: 'ACTIVE' });
      mockApollo.query.mockClear();

      service.loadIfNeeded();
      await Promise.resolve();

      expect(mockApollo.query).toHaveBeenCalled();
    });
  });

  describe('getJustEndedBonusPeriod()', () => {
    it('returns the just-ended bonus period from the response', async () => {
      const gqlBonusPeriod = makeGqlBonusPeriod({ id: '9', status: 'FINALIZED' });
      setup({ justEndedBonusPeriod: gqlBonusPeriod });

      const result = await service.getJustEndedBonusPeriod();

      expect(result?.id).toBe('9');
    });

    it('calls the JUST_ENDED_BONUS_PERIOD query and bypasses the Apollo cache', async () => {
      setup({ justEndedBonusPeriod: null });
      await service.getJustEndedBonusPeriod();
      expect(mockApollo.query).toHaveBeenCalledWith(
        expect.objectContaining({
          query: JUST_ENDED_BONUS_PERIOD,
          fetchPolicy: 'network-only',
        }),
      );
    });

    it('returns null when the response has no just-ended bonus period', async () => {
      setup({ justEndedBonusPeriod: null });
      const result = await service.getJustEndedBonusPeriod();
      expect(result).toBeNull();
    });

    it('returns null when data is null', async () => {
      setup(null);
      const result = await service.getJustEndedBonusPeriod();
      expect(result).toBeNull();
    });

    it('does not mutate the bonusPeriods signal', async () => {
      const gqlBonusPeriod = makeGqlBonusPeriod({ id: '9', status: 'FINALIZED' });
      setup({ justEndedBonusPeriod: gqlBonusPeriod });
      await service.getJustEndedBonusPeriod();
      expect(service.bonusPeriods()).toHaveLength(0);
    });
  });

  describe('getFinanceApprovalLog()', () => {
    it('returns the audit log entry from the response', async () => {
      setup({
        bonusPeriodFinanceApprovalLog: {
          id: 'audit-1',
          actor: { id: 'user-1', fullName: 'Augustin', email: 'augustin@example.com' },
          entityType: 'BONUS_PERIOD',
          entityId: '9',
          action: 'APPROVE',
          beforeState: null,
          afterState: null,
          stateDiff: null,
          performedAt: '2026-07-29T10:00:00Z',
        },
      });

      const result = await service.getFinanceApprovalLog('9');

      expect(result?.actor?.fullName).toBe('Augustin');
      expect(result?.performedAt).toBe('2026-07-29T10:00:00Z');
    });

    it('queries with the given bonusPeriodId', async () => {
      setup({ bonusPeriodFinanceApprovalLog: null });
      await service.getFinanceApprovalLog('9');
      expect(mockApollo.query).toHaveBeenCalledWith(
        expect.objectContaining({ variables: { bonusPeriodId: '9' } }),
      );
    });

    it('returns null when there is no approval log entry', async () => {
      setup({ bonusPeriodFinanceApprovalLog: null });
      const result = await service.getFinanceApprovalLog('9');
      expect(result).toBeNull();
    });

    it('returns null when data is null', async () => {
      setup(null);
      const result = await service.getFinanceApprovalLog('9');
      expect(result).toBeNull();
    });
  });

  describe('getById()', () => {
    it('returns the bonus period from the response', async () => {
      setup();
      const gqlBonusPeriod = {
        ...makeGqlBonusPeriod({ id: '7' }),
        piPeriod: null,
        clientProjects: [],
      };
      mockApollo.query.mockReturnValue(of({ data: { bonusPeriod: gqlBonusPeriod } }));

      const result = await service.getById('7');

      expect(result.id).toBe('7');
    });

    it('throws when the response has no data', async () => {
      setup();
      mockApollo.query.mockReturnValue(of({ data: null }));

      await expect(service.getById('7')).rejects.toThrow('Utilization period not found.');
    });

    it('propagates the error when the query throws', async () => {
      setup();
      mockApollo.query.mockImplementation(() => {
        throw new Error('Network error');
      });

      await expect(service.getById('7')).rejects.toThrow('Network error');
    });

    it('bypasses the Apollo cache so status changes from other pages are picked up', async () => {
      setup();
      mockApollo.query.mockReturnValue(
        of({
          data: { bonusPeriod: { ...makeGqlBonusPeriod(), piPeriod: null, clientProjects: [] } },
        }),
      );
      await service.getById('7');
      expect(mockApollo.query).toHaveBeenCalledWith(
        expect.objectContaining({ fetchPolicy: 'network-only' }),
      );
    });
  });

  describe('create()', () => {
    it('prepends a newly created bonus period to the list', async () => {
      setup();

      const newGqlBonusPeriod = makeGqlBonusPeriod({ id: '99', code: 'BP-25.2' });
      mockApollo.mutate.mockReturnValue(of({ data: { createBonusPeriod: newGqlBonusPeriod } }));

      const input: CreateBonusPeriodInput = {
        startDate: new Date('2025-04-01'),
        endDate: new Date('2025-06-30'),
      };

      await service.create(input);

      expect(service.bonusPeriods()).toHaveLength(1);
      expect(service.bonusPeriods()[0]?.id).toBe('99');
    });

    it('throws when mutation returns no data', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(of({ data: null }));

      const input: CreateBonusPeriodInput = {
        startDate: new Date('2025-04-01'),
        endDate: new Date('2025-06-30'),
      };

      await expect(service.create(input)).rejects.toThrow('Failed to create utilization period.');
    });
  });

  describe('update()', () => {
    it('replaces the matching bonus period with the updated result', async () => {
      const gqlBonusPeriod = makeGqlBonusPeriod({ id: '1', code: 'BP-25.1' });
      setup({ bonusPeriods: { content: [gqlBonusPeriod], meta: defaultMeta } });
      await service.load();

      const updatedGqlBonusPeriod = makeGqlBonusPeriod({
        id: '1',
        code: 'BP-25.1',
        startDate: '2025-04-01',
        endDate: '2025-06-30',
      });
      mockApollo.mutate.mockReturnValue(of({ data: { updateBonusPeriod: updatedGqlBonusPeriod } }));

      const input: UpdateBonusPeriodInput = {
        startDate: new Date('2025-04-01'),
        endDate: new Date('2025-06-30'),
      };

      await service.update('1', input);

      expect(service.bonusPeriods()[0]?.startDate).toBe('2025-04-01');
    });

    it('throws when mutation returns no data', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(of({ data: null }));

      const input: UpdateBonusPeriodInput = {
        startDate: new Date('2025-04-01'),
        endDate: new Date('2025-06-30'),
      };

      await expect(service.update('1', input)).rejects.toThrow(
        'Failed to update utilization period.',
      );
    });
  });

  describe('activate()', () => {
    it('updates the matching bonus period status to ACTIVE', async () => {
      const gqlBonusPeriod = makeGqlBonusPeriod({ id: '1', status: 'UPCOMING' });
      setup({ bonusPeriods: { content: [gqlBonusPeriod], meta: defaultMeta } });
      await service.load();

      mockApollo.mutate.mockReturnValue(
        of({ data: { updateBonusPeriod: makeGqlBonusPeriod({ id: '1', status: 'ACTIVE' }) } }),
      );

      await service.activate('1');

      expect(service.bonusPeriods()[0]?.status).toBe('ACTIVE');
    });

    it('throws when mutation returns no data', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(of({ data: null }));

      await expect(service.activate('1')).rejects.toThrow('Failed to activate utilization period.');
    });
  });

  describe('finalizeStaffingCaps()', () => {
    it('replaces the matching bonus period with the finalized result', async () => {
      const gqlBonusPeriod = makeGqlBonusPeriod({ id: '1', status: 'COMPUTING' });
      setup({ bonusPeriods: { content: [gqlBonusPeriod], meta: defaultMeta } });
      await service.load();

      const finalizedBonusPeriod = makeGqlBonusPeriod({ id: '1', status: 'FINANCE_REVIEW' });
      mockApollo.mutate.mockReturnValue(
        of({ data: { finalizeStaffingCaps: finalizedBonusPeriod } }),
      );

      await service.finalizeStaffingCaps('1');

      expect(service.bonusPeriods()[0]?.status).toBe('FINANCE_REVIEW');
    });

    it('throws when mutation returns no data', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(of({ data: null }));

      await expect(service.finalizeStaffingCaps('1')).rejects.toThrow(
        'Failed to finalize staffing caps.',
      );
    });
  });

  describe('delete()', () => {
    it('removes the bonus period from the list', async () => {
      const gqlBonusPeriod = makeGqlBonusPeriod({ id: '1' });
      setup({ bonusPeriods: { content: [gqlBonusPeriod], meta: defaultMeta } });
      await service.load();

      mockApollo.mutate.mockReturnValue(of({ data: { deleteBonusPeriod: { message: 'ok' } } }));

      await service.delete('1');

      expect(service.bonusPeriods()).toHaveLength(0);
    });
  });

  describe('assignPiPeriod()', () => {
    it('returns the updated bonus period detail', async () => {
      setup();
      const detail = {
        ...makeGqlBonusPeriod({ id: '1' }),
        piPeriod: { id: 'pi-1', code: 'PI-25.1' },
        clientProjects: [],
      };
      mockApollo.mutate.mockReturnValue(of({ data: { assignPiPeriodToBonusPeriod: detail } }));

      const result = await service.assignPiPeriod('1', 'pi-1');

      expect(result.piPeriod?.id).toBe('pi-1');
    });

    it('throws when mutation returns no data', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(of({ data: null }));

      await expect(service.assignPiPeriod('1', 'pi-1')).rejects.toThrow(
        'Failed to assign PI period.',
      );
    });

    it('marks the mutation context as silentBadRequest so the global error toast is suppressed', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(of({ data: null }));

      await service.assignPiPeriod('1', 'pi-1').catch(() => undefined);

      expect(mockApollo.mutate.mock.calls[0][0].context).toEqual({ silentBadRequest: true });
    });
  });

  describe('unassignPiPeriod()', () => {
    it('marks the mutation context as silentBadRequest so the global error toast is suppressed', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(of({ data: null }));

      await service.unassignPiPeriod('1').catch(() => undefined);

      expect(mockApollo.mutate.mock.calls[0][0].context).toEqual({ silentBadRequest: true });
    });

    it('throws when mutation returns no data', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(of({ data: null }));

      await expect(service.unassignPiPeriod('1')).rejects.toThrow('Failed to unassign PI period.');
    });
  });

  describe('assignClientProjects()', () => {
    it('throws when mutation returns no data', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(of({ data: null }));

      await expect(service.assignClientProjects('1', ['p-1'])).rejects.toThrow(
        'Failed to assign client projects.',
      );
    });
  });

  describe('unassignClientProjects()', () => {
    it('throws when mutation returns no data', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(of({ data: null }));

      await expect(service.unassignClientProjects('1', ['p-1'])).rejects.toThrow(
        'Failed to unassign client projects.',
      );
    });
  });
});
