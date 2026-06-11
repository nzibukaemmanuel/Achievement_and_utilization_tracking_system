import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { BonusConfigurationActionsService } from './bonus-configuration-actions.service';
import { SeniorityLevelService } from './seniority-level.service';
import { BonusConfigurationStore } from '@store/bonus-configuration.store';
import { ToastService } from '@core/services/toast/toast.service';

// ── BonusConfigurationActionsService ─────────────────────────────────────────

describe('BonusConfigurationActionsService', () => {
  let svc: BonusConfigurationActionsService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    svc = TestBed.inject(BonusConfigurationActionsService);
  });

  it('saveCounter starts at 0', () => {
    expect(svc.saveCounter()).toBe(0);
  });

  it('saving starts as false', () => {
    expect(svc.saving()).toBe(false);
  });

  it('hasChanges starts as false', () => {
    expect(svc.hasChanges()).toBe(false);
  });

  it('requestSave increments saveCounter by 1', () => {
    svc.requestSave();
    expect(svc.saveCounter()).toBe(1);
  });

  it('calling requestSave twice gives a saveCounter of 2', () => {
    svc.requestSave();
    svc.requestSave();
    expect(svc.saveCounter()).toBe(2);
  });

  it('saving can be set to true', () => {
    svc.saving.set(true);
    expect(svc.saving()).toBe(true);
  });

  it('saving can be toggled back to false', () => {
    svc.saving.set(true);
    svc.saving.set(false);
    expect(svc.saving()).toBe(false);
  });

  it('hasChanges can be set to true', () => {
    svc.hasChanges.set(true);
    expect(svc.hasChanges()).toBe(true);
  });

  it('hasChanges can be toggled back to false', () => {
    svc.hasChanges.set(true);
    svc.hasChanges.set(false);
    expect(svc.hasChanges()).toBe(false);
  });
});

// ── SeniorityLevelService ─────────────────────────────────────────────────────

const makeGqlLevel = (overrides = {}) => ({
  id: 'sl-1',
  name: 'EX',
  clientBillableAmt: 100,
  clientNonBillableAmt: 80,
  internalApprovedAmt: 60,
  createdAt: null,
  updatedAt: null,
  ...overrides,
});

describe('SeniorityLevelService', () => {
  let service: SeniorityLevelService;
  let mockApollo: { query: ReturnType<typeof vi.fn>; mutate: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    mockApollo = {
      query: vi.fn().mockReturnValue(of({ data: { seniorityLevels: { content: [] } } })),
      mutate: vi.fn().mockReturnValue(of({ data: null })),
    };
    TestBed.configureTestingModule({
      providers: [SeniorityLevelService, { provide: Apollo, useValue: mockApollo }],
    });
    service = TestBed.inject(SeniorityLevelService);
  });

  afterEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  describe('getAll()', () => {
    it('returns an empty array when there are no levels', async () => {
      expect(await service.getAll()).toEqual([]);
    });

    it('maps GQL response to BonusConfigEntry shape', async () => {
      mockApollo.query.mockReturnValue(
        of({ data: { seniorityLevels: { content: [makeGqlLevel()] } } }),
      );
      const result = await service.getAll();
      expect(result).toHaveLength(1);
      expect(result[0]).toMatchObject({ id: 'sl-1', clientBillableAmt: 100 });
    });

    it('applies SENIORITY_DISPLAY_NAMES for known codes', async () => {
      mockApollo.query.mockReturnValue(
        of({ data: { seniorityLevels: { content: [makeGqlLevel({ name: 'SA' })] } } }),
      );
      const [entry] = await service.getAll();
      expect(entry.name).toBe('Senior Associate');
    });

    it('applies SENIORITY_DISPLAY_NAMES for EX code', async () => {
      mockApollo.query.mockReturnValue(
        of({ data: { seniorityLevels: { content: [makeGqlLevel({ name: 'EX' })] } } }),
      );
      const [entry] = await service.getAll();
      expect(entry.name).toBe('Expert');
    });

    it('falls back to the raw name for unknown codes', async () => {
      mockApollo.query.mockReturnValue(
        of({ data: { seniorityLevels: { content: [makeGqlLevel({ name: 'XX' })] } } }),
      );
      const [entry] = await service.getAll();
      expect(entry.name).toBe('XX');
    });

    it('returns [] when data is null', async () => {
      mockApollo.query.mockReturnValue(of({ data: null }));
      expect(await service.getAll()).toEqual([]);
    });

    it('maps null amounts correctly', async () => {
      mockApollo.query.mockReturnValue(
        of({
          data: {
            seniorityLevels: {
              content: [
                makeGqlLevel({
                  clientBillableAmt: null,
                  clientNonBillableAmt: null,
                  internalApprovedAmt: null,
                }),
              ],
            },
          },
        }),
      );
      const [entry] = await service.getAll();
      expect(entry.clientBillableAmt).toBeNull();
      expect(entry.clientNonBillableAmt).toBeNull();
      expect(entry.internalApprovedAmt).toBeNull();
    });
  });

  describe('updateBonusAmounts()', () => {
    it('returns the mapped entry on success', async () => {
      mockApollo.mutate.mockReturnValue(
        of({
          data: { updateSeniorityLevelBonusAmounts: makeGqlLevel({ clientBillableAmt: 200 }) },
        }),
      );
      const result = await service.updateBonusAmounts({
        id: 'sl-1',
        clientBillableAmt: 200,
        clientNonBillableAmt: 80,
        internalApprovedAmt: 60,
      });
      expect(result.id).toBe('sl-1');
      expect(result.clientBillableAmt).toBe(200);
    });

    it('throws when the mutation response is null', async () => {
      mockApollo.mutate.mockReturnValue(of({ data: { updateSeniorityLevelBonusAmounts: null } }));
      await expect(
        service.updateBonusAmounts({
          id: 'sl-1',
          clientBillableAmt: null,
          clientNonBillableAmt: null,
          internalApprovedAmt: null,
        }),
      ).rejects.toThrow('Failed to update seniority level sl-1.');
    });
  });
});

// ── BonusConfigurationStore ───────────────────────────────────────────────────

const makeEntry = (overrides = {}) => ({
  id: 'sl-1',
  name: 'Expert',
  clientBillableAmt: 100,
  clientNonBillableAmt: 80,
  internalApprovedAmt: 60,
  ...overrides,
});

describe('BonusConfigurationStore', () => {
  let store: InstanceType<typeof BonusConfigurationStore>;
  let mockSvc: { getAll: ReturnType<typeof vi.fn>; updateBonusAmounts: ReturnType<typeof vi.fn> };
  let mockToast: { error: ReturnType<typeof vi.fn>; success: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    mockSvc = {
      getAll: vi.fn().mockResolvedValue([]),
      updateBonusAmounts: vi.fn().mockResolvedValue(makeEntry()),
    };
    mockToast = { error: vi.fn(), success: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        BonusConfigurationStore,
        BonusConfigurationActionsService,
        { provide: SeniorityLevelService, useValue: mockSvc },
        { provide: ToastService, useValue: mockToast },
      ],
    });
    store = TestBed.inject(BonusConfigurationStore);
  });

  afterEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  describe('initial state', () => {
    it('entries starts empty', () => {
      expect(store.entries()).toEqual([]);
    });

    it('loading starts as false', () => {
      expect(store.loading()).toBe(false);
    });
  });

  describe('load()', () => {
    it('populates entries from the service', async () => {
      mockSvc.getAll.mockResolvedValue([makeEntry()]);
      await store.load();
      expect(store.entries()).toHaveLength(1);
      expect(store.entries()[0].name).toBe('Expert');
    });

    it('sets loading to false after a successful load', async () => {
      await store.load();
      expect(store.loading()).toBe(false);
    });

    it('shows error toast when getAll rejects', async () => {
      mockSvc.getAll.mockRejectedValue(new Error('api error'));
      await store.load();
      expect(mockToast.error).toHaveBeenCalledWith('Failed to load bonus configurations.');
    });

    it('sets loading to false even after an error', async () => {
      mockSvc.getAll.mockRejectedValue(new Error('err'));
      await store.load();
      expect(store.loading()).toBe(false);
    });
  });

  describe('saveAll()', () => {
    it('calls success toast on save', async () => {
      await store.saveAll([]);
      expect(mockToast.success).toHaveBeenCalledWith('Saved bonus configuration.');
    });

    it('updates entries with the saved values', async () => {
      mockSvc.getAll.mockResolvedValue([makeEntry()]);
      await store.load();
      mockSvc.updateBonusAmounts.mockResolvedValue(makeEntry({ clientBillableAmt: 999 }));
      await store.saveAll([
        { id: 'sl-1', clientBillableAmt: 999, clientNonBillableAmt: 80, internalApprovedAmt: 60 },
      ]);
      expect(store.entries()[0].clientBillableAmt).toBe(999);
    });

    it('shows error toast when update rejects', async () => {
      mockSvc.getAll.mockResolvedValue([makeEntry()]);
      await store.load();
      mockSvc.updateBonusAmounts.mockRejectedValue(new Error('save error'));
      await store.saveAll([
        {
          id: 'sl-1',
          clientBillableAmt: null,
          clientNonBillableAmt: null,
          internalApprovedAmt: null,
        },
      ]);
      expect(mockToast.error).toHaveBeenCalledWith('Failed to save bonus configuration.');
    });

    it('resets saving signal to false after completion', async () => {
      const actions = TestBed.inject(BonusConfigurationActionsService);
      await store.saveAll([]);
      expect(actions.saving()).toBe(false);
    });
  });
});
