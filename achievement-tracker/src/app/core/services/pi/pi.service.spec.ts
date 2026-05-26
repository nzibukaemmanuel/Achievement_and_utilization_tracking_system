import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { ToastService } from '@core/services/toast/toast.service';
import { PiService } from './pi.service';
import type { CreatePiInput } from '@pi/types/pi.types';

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

  const setup = async (queryData: unknown = { piPeriods: { content: [] } }) => {
    TestBed.resetTestingModule();
    mockApollo = {
      query: vi.fn().mockReturnValue(of({ data: queryData })),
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
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
  };

  afterEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  describe('load()', () => {
    it('populates piPeriods signal from GraphQL response', async () => {
      const gqlPi = makeGqlPi();
      await setup({ piPeriods: { content: [gqlPi] } });

      expect(service.piPeriods()).toHaveLength(1);
      expect(service.piPeriods()[0]?.id).toBe('1');
      expect(service.piPeriods()[0]?.code).toBe('PI-25.1');
    });

    it('leaves piPeriods empty when data is null', async () => {
      await setup(null);
      expect(service.piPeriods()).toHaveLength(0);
    });

    it('shows toast error when query fails', async () => {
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
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();

      expect(mockToast.error).toHaveBeenCalledWith('Failed to load PI periods.');
    });

    it('sets loading to false after successful load', async () => {
      await setup({ piPeriods: { content: [] } });
      expect(service.loading()).toBe(false);
    });

    it('maps endDate to null when absent', async () => {
      const gqlPi = makeGqlPi({ endDate: null });
      await setup({ piPeriods: { content: [gqlPi] } });
      expect(service.piPeriods()[0]?.endDate).toBeNull();
    });
  });

  describe('create()', () => {
    it('prepends a newly created PI to the list', async () => {
      await setup({ piPeriods: { content: [] } });

      const newGqlPi = makeGqlPi({ id: '99', code: 'PI-25.2', status: 'UPCOMING' });
      mockApollo.mutate.mockReturnValue(of({ data: { createNewPiPeriod: newGqlPi } }));

      const input: CreatePiInput = {
        name: 'PI-25.2',
        startDate: new Date('2025-04-01'),
        endDate: new Date('2025-06-30'),
        scoringFrameworkId: '5',
      };

      await service.create(input);

      expect(service.piPeriods()).toHaveLength(1);
      expect(service.piPeriods()[0]?.id).toBe('99');
    });

    it('throws when startDate is missing', async () => {
      await setup({ piPeriods: { content: [] } });

      const input: CreatePiInput = {
        name: 'PI-25.2',
        startDate: null,
        endDate: new Date('2025-06-30'),
        scoringFrameworkId: '5',
      };

      await expect(service.create(input)).rejects.toThrow('Start and end dates are required.');
    });

    it('throws when endDate is missing', async () => {
      await setup({ piPeriods: { content: [] } });

      const input: CreatePiInput = {
        name: 'PI-25.2',
        startDate: new Date('2025-04-01'),
        endDate: null,
        scoringFrameworkId: '5',
      };

      await expect(service.create(input)).rejects.toThrow('Start and end dates are required.');
    });

    it('throws when mutation returns no data', async () => {
      await setup({ piPeriods: { content: [] } });
      mockApollo.mutate.mockReturnValue(of({ data: null }));

      const input: CreatePiInput = {
        name: 'PI-25.2',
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
      await setup({ piPeriods: { content: [gqlPi] } });

      const updatedGqlPi = makeGqlPi({ id: '1', status: 'ACTIVE' });
      mockApollo.mutate.mockReturnValue(of({ data: { updatePiPeriod: updatedGqlPi } }));

      await service.activate('1');

      expect(service.piPeriods()[0]?.status).toBe('ACTIVE');
    });
  });

  describe('deactivate()', () => {
    it('updates the matching PI status to UPCOMING', async () => {
      const gqlPi = makeGqlPi({ id: '1', status: 'ACTIVE' });
      await setup({ piPeriods: { content: [gqlPi] } });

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
      await setup({ piPeriods: { content: [pi1, pi2] } });

      mockApollo.mutate.mockReturnValue(of({ data: { deletePiPeriod: { message: 'ok' } } }));

      await service.delete('1');

      expect(service.piPeriods()).toHaveLength(1);
      expect(service.piPeriods()[0]?.id).toBe('2');
    });
  });
});
