import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { ToastService } from '@core/services/toast/toast.service';
import { PiService } from './pi.service';
import type { CreatePiInput } from '@core/types/pi.types';

const defaultMeta = { totalElements: 0, totalPages: 1, currentPage: 0 };

const makeGqlPi = (
  overrides: Partial<{
    id: string;
    code: string;
    startDate: string;
    endDate: string | null;
    status: string;
  }> = {},
) => ({
  id: '1',
  code: 'PI-25.1',
  startDate: '2025-01-01',
  endDate: '2025-03-31',
  status: 'UPCOMING' as const,
  ...overrides,
});

describe('PiService', () => {
  let service: PiService;
  let mockApollo: { query: ReturnType<typeof vi.fn>; mutate: ReturnType<typeof vi.fn> };
  let mockToast: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  const setup = (queryData?: unknown) => {
    TestBed.resetTestingModule();
    mockApollo = {
      query: vi
        .fn()
        .mockReturnValue(
          of({ data: queryData ?? { piPeriods: { content: [], meta: defaultMeta } } }),
        ),
      mutate: vi.fn().mockReturnValue(of({ data: null })),
    };
    mockToast = { success: vi.fn(), error: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        PiService,
        { provide: Apollo, useValue: mockApollo },
        { provide: ToastService, useValue: mockToast },
      ],
    });

    service = TestBed.inject(PiService);
  };

  afterEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  describe('load()', () => {
    it('populates piPeriods signal from GraphQL response', async () => {
      const gqlPi = makeGqlPi();
      setup({ piPeriods: { content: [gqlPi], meta: defaultMeta } });

      await service.load();

      expect(service.piPeriods()).toHaveLength(1);
      expect(service.piPeriods()[0]?.id).toBe('1');
      expect(service.piPeriods()[0]?.code).toBe('PI-25.1');
    });

    it('leaves piPeriods empty when data is null', async () => {
      setup(null);
      await service.load();
      expect(service.piPeriods()).toHaveLength(0);
    });

    it('shows toast error when query fails', async () => {
      TestBed.resetTestingModule();
      mockApollo = {
        query: vi.fn().mockReturnValue(throwError(() => new Error('network'))),
        mutate: vi.fn(),
      };
      mockToast = { success: vi.fn(), error: vi.fn() };

      TestBed.configureTestingModule({
        providers: [
          PiService,
          { provide: Apollo, useValue: mockApollo },
          { provide: ToastService, useValue: mockToast },
        ],
      });
      service = TestBed.inject(PiService);

      await service.load();

      expect(mockToast.error).toHaveBeenCalledWith('Failed to load PI periods.');
    });

    it('sets loading to false after successful load', async () => {
      setup();
      await service.load();
      expect(service.loading()).toBe(false);
    });

    it('maps endDate to null when absent', async () => {
      const gqlPi = makeGqlPi({ endDate: null });
      setup({ piPeriods: { content: [gqlPi], meta: defaultMeta } });

      await service.load();

      expect(service.piPeriods()[0]?.endDate).toBeNull();
    });
  });

  describe('create()', () => {
    it('prepends a newly created PI to the list', async () => {
      setup();

      const newGqlPi = makeGqlPi({ id: '99', code: 'PI-25.2', status: 'UPCOMING' });
      mockApollo.mutate.mockReturnValue(of({ data: { createNewPiPeriod: newGqlPi } }));

      const input: CreatePiInput = {
        startDate: new Date('2025-04-01'),
        endDate: new Date('2025-06-30'),
        scoringFrameworkId: '5',
      };

      await service.create(input);

      expect(service.piPeriods()).toHaveLength(1);
      expect(service.piPeriods()[0]?.id).toBe('99');
    });

    it('throws when startDate is missing', async () => {
      setup();

      const input: CreatePiInput = {
        startDate: null,
        endDate: new Date('2025-06-30'),
        scoringFrameworkId: '5',
      };

      await expect(service.create(input)).rejects.toThrow('Start and end dates are required.');
    });

    it('throws when endDate is missing', async () => {
      setup();

      const input: CreatePiInput = {
        startDate: new Date('2025-04-01'),
        endDate: null,
        scoringFrameworkId: '5',
      };

      await expect(service.create(input)).rejects.toThrow('Start and end dates are required.');
    });

    it('throws when mutation returns no data', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(of({ data: null }));

      const input: CreatePiInput = {
        startDate: new Date('2025-04-01'),
        endDate: new Date('2025-06-30'),
        scoringFrameworkId: '5',
      };

      await expect(service.create(input)).rejects.toThrow('Failed to create PI period.');
    });
  });

  describe('activate()', () => {
    it('updates the matching PI status to ACTIVE', async () => {
      const gqlPi = makeGqlPi({ id: '1', status: 'UPCOMING' });
      setup({ piPeriods: { content: [gqlPi], meta: defaultMeta } });
      await service.load();

      const updatedGqlPi = makeGqlPi({ id: '1', status: 'ACTIVE' });
      mockApollo.mutate.mockReturnValue(of({ data: { updatePiPeriod: updatedGqlPi } }));

      await service.activate('1');

      expect(service.piPeriods()[0]?.status).toBe('ACTIVE');
    });
  });

  describe('deactivate()', () => {
    it('updates the matching PI status to UPCOMING', async () => {
      const gqlPi = makeGqlPi({ id: '1', status: 'ACTIVE' });
      setup({ piPeriods: { content: [gqlPi], meta: defaultMeta } });
      await service.load();

      const updatedGqlPi = makeGqlPi({ id: '1', status: 'UPCOMING' });
      mockApollo.mutate.mockReturnValue(of({ data: { updatePiPeriod: updatedGqlPi } }));

      await service.deactivate('1');

      expect(service.piPeriods()[0]?.status).toBe('UPCOMING');
    });
  });

  describe('delete()', () => {
    it('removes the PI from the list by id', async () => {
      const pi1 = makeGqlPi({ id: '1' });
      const pi2 = makeGqlPi({ id: '2', code: 'PI-25.2' });
      setup({ piPeriods: { content: [pi1, pi2], meta: defaultMeta } });
      await service.load();

      mockApollo.mutate.mockReturnValue(of({ data: { deletePiPeriod: { message: 'ok' } } }));

      await service.delete('1');

      expect(service.piPeriods()).toHaveLength(1);
      expect(service.piPeriods()[0]?.id).toBe('2');
    });
  });

  describe('getById()', () => {
    it('returns a mapped PI when data is present', async () => {
      const gqlPi = makeGqlPi({ id: '5', code: 'PI-26.1' });
      setup();
      mockApollo.query.mockReturnValue(of({ data: { piPeriod: gqlPi } }));
      const result = await service.getById('5');
      expect(result.id).toBe('5');
      expect(result.code).toBe('PI-26.1');
    });

    it('throws when piPeriod data is null', async () => {
      setup();
      mockApollo.query.mockReturnValue(of({ data: { piPeriod: null } }));
      await expect(service.getById('5')).rejects.toThrow('PI period not found.');
    });
  });

  describe('getProjectScores()', () => {
    it('returns scores data when available', async () => {
      setup();
      const scores = { projectScores: [], metricColumns: ['Quality'] };
      mockApollo.query.mockReturnValue(
        of({ data: { getProjectScoresWithTargetAchievement: scores } }),
      );
      const result = await service.getProjectScores('pi-1');
      expect(result.metricColumns).toContain('Quality');
    });

    it('throws when data is null', async () => {
      setup();
      mockApollo.query.mockReturnValue(
        of({ data: { getProjectScoresWithTargetAchievement: null } }),
      );
      await expect(service.getProjectScores('pi-1')).rejects.toThrow('Project scores not found.');
    });
  });

  describe('unassignProjects()', () => {
    it('calls the unassign mutation without error', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(of({ data: {} }));
      await expect(service.unassignProjects('pi-1', ['p-1'])).resolves.not.toThrow();
      expect(mockApollo.mutate).toHaveBeenCalledTimes(1);
    });
  });

  describe('assignProjects()', () => {
    it('calls the assign mutation without error', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(of({ data: {} }));
      await expect(service.assignProjects('pi-1', ['p-1'])).resolves.not.toThrow();
      expect(mockApollo.mutate).toHaveBeenCalledTimes(1);
    });
  });

  describe('addPiObjectiveScore()', () => {
    it('calls the mutation without error', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(of({ data: {} }));
      await expect(service.addPiObjectiveScore('p-1', 8, 90)).resolves.not.toThrow();
    });
  });

  describe('submitProjectPiObjectiveScores()', () => {
    it('calls the mutation without error', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(of({ data: {} }));
      await expect(
        service.submitProjectPiObjectiveScores('p-1', 'pi-1', [
          { businessValue: 5, achievementScore: 80 },
        ]),
      ).resolves.not.toThrow();
    });
  });
});
