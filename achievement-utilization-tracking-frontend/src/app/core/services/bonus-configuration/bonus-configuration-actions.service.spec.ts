import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { BonusConfigurationActionsService } from './bonus-configuration-actions.service';
import { SeniorityLevelService } from './seniority-level.service';
import { BonusConfigurationStore } from '@store/bonus-configuration.store';
import { ToastService } from '@core/services/toast/toast.service';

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

  it('editing starts as false', () => {
    expect(svc.editing()).toBe(false);
  });

  it('editing can be set to true', () => {
    svc.editing.set(true);
    expect(svc.editing()).toBe(true);
  });

  it('editing can be toggled back to false', () => {
    svc.editing.set(true);
    svc.editing.set(false);
    expect(svc.editing()).toBe(false);
  });
});

const makeGqlLevel = (overrides = {}) => ({
  id: 'sl-1',
  name: 'EX',
  clientBillableAmt: 100,
  clientNonBillableAmt: 80,
  internalApprovedAmt: 60,
  bonusEligible: true,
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

  describe('load()', () => {
    it('leaves entries empty when there are no levels', async () => {
      await service.load();
      expect(service.entries()).toEqual([]);
    });

    it('maps GQL response to BonusConfigEntry shape', async () => {
      mockApollo.query.mockReturnValue(
        of({ data: { seniorityLevels: { content: [makeGqlLevel()] } } }),
      );
      await service.load();
      expect(service.entries()).toHaveLength(1);
      expect(service.entries()[0]).toMatchObject({ id: 'sl-1', clientBillableAmt: 100 });
    });

    it('applies SENIORITY_CODE_TO_LEVEL for known codes', async () => {
      mockApollo.query.mockReturnValue(
        of({ data: { seniorityLevels: { content: [makeGqlLevel({ name: 'SA' })] } } }),
      );
      await service.load();
      expect(service.entries()[0].name).toBe('Senior Associate');
    });

    it('applies SENIORITY_CODE_TO_LEVEL for EX code', async () => {
      mockApollo.query.mockReturnValue(
        of({ data: { seniorityLevels: { content: [makeGqlLevel({ name: 'EX' })] } } }),
      );
      await service.load();
      expect(service.entries()[0].name).toBe('Expert');
    });

    it('falls back to the raw name for unknown codes', async () => {
      mockApollo.query.mockReturnValue(
        of({ data: { seniorityLevels: { content: [makeGqlLevel({ name: 'XX' })] } } }),
      );
      await service.load();
      expect(service.entries()[0].name).toBe('XX');
    });

    it('leaves entries empty when data is null', async () => {
      mockApollo.query.mockReturnValue(of({ data: null }));
      await service.load();
      expect(service.entries()).toEqual([]);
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
      await service.load();
      const [entry] = service.entries();
      expect(entry.clientBillableAmt).toBeNull();
      expect(entry.clientNonBillableAmt).toBeNull();
      expect(entry.internalApprovedAmt).toBeNull();
    });

    it('sets loading to false after a successful load', async () => {
      await service.load();
      expect(service.loading()).toBe(false);
    });
  });

  describe('setBonusEligible()', () => {
    beforeEach(async () => {
      mockApollo.query.mockReturnValue(
        of({ data: { seniorityLevels: { content: [makeGqlLevel()] } } }),
      );
      await service.load();
    });

    it('keeps the new value once the backend confirms it', async () => {
      mockApollo.mutate.mockReturnValue(
        of({
          data: {
            updateSeniorityLevelBonusEligibility: makeGqlLevel({ bonusEligible: false }),
          },
        }),
      );
      await service.setBonusEligible('sl-1', false);
      expect(service.entries()[0].bonusEligible).toBe(false);
    });

    it('sends the id and the new value to the mutation', async () => {
      mockApollo.mutate.mockReturnValue(
        of({
          data: {
            updateSeniorityLevelBonusEligibility: makeGqlLevel({ bonusEligible: false }),
          },
        }),
      );
      await service.setBonusEligible('sl-1', false);
      expect(mockApollo.mutate).toHaveBeenCalledWith(
        expect.objectContaining({ variables: { id: 'sl-1', bonusEligible: false } }),
      );
    });

    it('puts the old value back and rethrows when the mutation fails', async () => {
      mockApollo.mutate.mockReturnValue(throwError(() => new Error('403')));
      await expect(service.setBonusEligible('sl-1', false)).rejects.toThrow('403');
      expect(service.entries()[0].bonusEligible).toBe(true);
    });

    it('puts the old value back when the response has no level', async () => {
      mockApollo.mutate.mockReturnValue(
        of({ data: { updateSeniorityLevelBonusEligibility: null } }),
      );
      await expect(service.setBonusEligible('sl-1', false)).rejects.toThrow(
        'Failed to update bonus eligibility for seniority level sl-1.',
      );
      expect(service.entries()[0].bonusEligible).toBe(true);
    });
  });

  describe('saveAll()', () => {
    it('merges the mutated amounts into entries on success', async () => {
      mockApollo.query.mockReturnValue(
        of({ data: { seniorityLevels: { content: [makeGqlLevel()] } } }),
      );
      await service.load();

      mockApollo.mutate.mockReturnValue(
        of({
          data: { updateSeniorityLevelBonusAmounts: makeGqlLevel({ clientBillableAmt: 200 }) },
        }),
      );
      await service.saveAll([
        { id: 'sl-1', clientBillableAmt: 200, clientNonBillableAmt: 80, internalApprovedAmt: 60 },
      ]);

      expect(service.entries()[0].clientBillableAmt).toBe(200);
    });

    it('throws when the mutation response is null', async () => {
      mockApollo.mutate.mockReturnValue(of({ data: { updateSeniorityLevelBonusAmounts: null } }));
      await expect(
        service.saveAll([
          {
            id: 'sl-1',
            clientBillableAmt: null,
            clientNonBillableAmt: null,
            internalApprovedAmt: null,
          },
        ]),
      ).rejects.toThrow('Failed to update seniority level sl-1.');
    });
  });
});

const makeEntry = (overrides = {}) => ({
  id: 'sl-1',
  name: 'Expert',
  clientBillableAmt: 100,
  clientNonBillableAmt: 80,
  internalApprovedAmt: 60,
  bonusEligible: true,
  ...overrides,
});

describe('BonusConfigurationStore', () => {
  let store: InstanceType<typeof BonusConfigurationStore>;
  let mockSvc: {
    entries: ReturnType<typeof signal<ReturnType<typeof makeEntry>[]>>;
    loading: ReturnType<typeof signal<boolean>>;
    load: ReturnType<typeof vi.fn>;
    loadIfNeeded: ReturnType<typeof vi.fn>;
    saveAll: ReturnType<typeof vi.fn>;
    setBonusEligible: ReturnType<typeof vi.fn>;
  };
  let mockToast: { error: ReturnType<typeof vi.fn>; success: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    const entries = signal<ReturnType<typeof makeEntry>[]>([]);
    mockSvc = {
      entries,
      loading: signal(false),
      load: vi.fn().mockResolvedValue(undefined),
      loadIfNeeded: vi.fn().mockResolvedValue(undefined),
      setBonusEligible: vi.fn().mockResolvedValue(undefined),
      saveAll: vi.fn().mockImplementation(async (changes: { id: string }[]) => {
        entries.update((list) =>
          list.map((e) => {
            const change = changes.find((c) => c.id === e.id);
            return change ? { ...e, ...change } : e;
          }),
        );
      }),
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

    it('calls loadIfNeeded on the service on init', () => {
      expect(mockSvc.loadIfNeeded).toHaveBeenCalledTimes(1);
    });
  });

  describe('load()', () => {
    it('delegates to service.load()', async () => {
      await store.load();
      expect(mockSvc.load).toHaveBeenCalledTimes(1);
    });

    it('reflects entries once the service signal is populated', async () => {
      mockSvc.entries.set([makeEntry()]);
      await store.load();
      expect(store.entries()).toHaveLength(1);
      expect(store.entries()[0].name).toBe('Expert');
    });
  });

  describe('setBonusEligible()', () => {
    it('delegates to the service and toasts success when turned on', async () => {
      await store.setBonusEligible('sl-1', true);
      expect(mockSvc.setBonusEligible).toHaveBeenCalledWith('sl-1', true);
      expect(mockToast.success).toHaveBeenCalledWith('Position is now bonus eligible.');
    });

    it('toasts success when turned off', async () => {
      await store.setBonusEligible('sl-1', false);
      expect(mockToast.success).toHaveBeenCalledWith('Position is no longer bonus eligible.');
    });

    it('toasts an error and does not throw when the service fails', async () => {
      mockSvc.setBonusEligible.mockRejectedValue(new Error('boom'));
      await expect(store.setBonusEligible('sl-1', true)).resolves.toBeUndefined();
      expect(mockToast.error).toHaveBeenCalledWith(
        'Could not update bonus eligibility. Please try again.',
      );
      expect(mockToast.success).not.toHaveBeenCalled();
    });
  });

  describe('saveAll()', () => {
    it('calls success toast on save', async () => {
      await store.saveAll([]);
      expect(mockToast.success).toHaveBeenCalledWith('Saved bonus configuration.');
    });

    it('updates entries with the saved values', async () => {
      mockSvc.entries.set([makeEntry()]);
      await store.saveAll([
        { id: 'sl-1', clientBillableAmt: 999, clientNonBillableAmt: 80, internalApprovedAmt: 60 },
      ]);
      expect(store.entries()[0].clientBillableAmt).toBe(999);
    });

    it('resets saving signal to false after completion', async () => {
      const actions = TestBed.inject(BonusConfigurationActionsService);
      await store.saveAll([]);
      expect(actions.saving()).toBe(false);
    });
  });
});
