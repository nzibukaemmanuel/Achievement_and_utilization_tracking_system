import { TestBed } from '@angular/core/testing';
import { ViewFrameworkModalStore } from './view-framework-modal.store';
import { ScoringFrameworksService } from '@core/services/configurations/scoring-frameworks.service';
import { ToastService } from '@core/services/toast/toast.service';
import type { ScoringFrameworkDetail, FrameworkMetricRow } from '@core/types/configuration.types';

const makeMetricRow = (overrides: Partial<FrameworkMetricRow> = {}): FrameworkMetricRow => ({
  id: 'row-1',
  configId: 'config-1',
  name: 'Quality',
  weight: 0.5,
  ...overrides,
});

const makeFrameworkDetail = (
  overrides: Partial<ScoringFrameworkDetail> = {},
): ScoringFrameworkDetail => ({
  id: 'f-1',
  name: 'Engineering Framework',
  status: 'Active',
  metrics: [makeMetricRow()],
  piCodes: [],
  ...overrides,
});

describe('ViewFrameworkModalStore', () => {
  let store: InstanceType<typeof ViewFrameworkModalStore>;
  let mockFrameworksService: {
    getById: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
  };
  let mockToast: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    mockFrameworksService = {
      getById: vi.fn().mockResolvedValue(makeFrameworkDetail()),
      update: vi.fn().mockResolvedValue(undefined),
    };
    mockToast = { success: vi.fn(), error: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        ViewFrameworkModalStore,
        { provide: ScoringFrameworksService, useValue: mockFrameworksService },
        { provide: ToastService, useValue: mockToast },
      ],
    });
    store = TestBed.inject(ViewFrameworkModalStore);
  });

  afterEach(() => vi.clearAllMocks());

  // ── Initial state ────────────────────────────────────────────────────────

  it('initialises frameworkId as an empty string', () => {
    expect(store.frameworkId()).toBe('');
  });

  it('initialises loading as true', () => {
    expect(store.loading()).toBe(true);
  });

  it('initialises saving as false', () => {
    expect(store.saving()).toBe(false);
  });

  it('initialises isEditing as false', () => {
    expect(store.isEditing()).toBe(false);
  });

  it('initialises canModifyFramework as false', () => {
    expect(store.canModifyFramework()).toBe(false);
  });

  it('initialises frameworkName as an empty string', () => {
    expect(store.frameworkName()).toBe('');
  });

  it('initialises frameworkStatus as empty, then loads it from the framework', async () => {
    expect(store.frameworkStatus()).toBe('');

    await store.load('f-1', false);
    expect(store.frameworkStatus()).toBe('Active');

    mockFrameworksService.getById.mockResolvedValue(makeFrameworkDetail({ status: 'Deactivated' }));
    await store.load('f-1', false);
    expect(store.frameworkStatus()).toBe('Deactivated');
  });

  it('initialises usage as an empty string', () => {
    expect(store.usage()).toBe('');
  });

  it('initialises metricRows as an empty array', () => {
    expect(store.metricRows()).toEqual([]);
  });

  it('initialises piCodes as an empty array', () => {
    expect(store.piCodes()).toEqual([]);
  });

  it('initialises editName as an empty string', () => {
    expect(store.editName()).toBe('');
  });

  it('initialises editMetrics as an empty array', () => {
    expect(store.editMetrics()).toEqual([]);
  });

  // ── canEdit computed ─────────────────────────────────────────────────────

  describe('canEdit', () => {
    it('is false when canModifyFramework is false and piCodes is empty', () => {
      expect(store.canEdit()).toBe(false);
    });

    it('is true when canModifyFramework is true and piCodes is empty', async () => {
      mockFrameworksService.getById.mockResolvedValue(makeFrameworkDetail({ piCodes: [] }));
      await store.load('f-1', true);
      expect(store.canEdit()).toBe(true);
    });

    it('is false when canModifyFramework is true but piCodes is non-empty', async () => {
      mockFrameworksService.getById.mockResolvedValue(
        makeFrameworkDetail({ piCodes: ['PI-25.1'] }),
      );
      await store.load('f-1', true);
      expect(store.canEdit()).toBe(false);
    });

    it('is false when the PI codes could not be read, since the framework may be in use', async () => {
      mockFrameworksService.getById.mockResolvedValue(makeFrameworkDetail({ piCodes: null }));
      await store.load('f-1', true);
      expect(store.canEdit()).toBe(false);
    });
  });

  // ── totalWeight computed ─────────────────────────────────────────────────

  describe('totalWeight', () => {
    it('is 0 when metricRows is empty', () => {
      expect(store.totalWeight()).toBe(0);
    });

    it('sums metricRows weights and rounds the result', async () => {
      mockFrameworksService.getById.mockResolvedValue(
        makeFrameworkDetail({
          metrics: [
            makeMetricRow({ id: 'r-1', weight: 0.1 }),
            makeMetricRow({ id: 'r-2', weight: 0.2 }),
          ],
        }),
      );
      await store.load('f-1', false);
      expect(store.totalWeight()).toBe(0.3);
    });
  });

  // ── editTotalWeight computed ─────────────────────────────────────────────

  describe('editTotalWeight', () => {
    it('is 0 when editMetrics is empty', () => {
      expect(store.editTotalWeight()).toBe(0);
    });

    it('sums editMetrics weights and rounds the result', async () => {
      mockFrameworksService.getById.mockResolvedValue(
        makeFrameworkDetail({
          metrics: [
            makeMetricRow({ id: 'r-1', weight: 0.3 }),
            makeMetricRow({ id: 'r-2', weight: 0.3 }),
          ],
        }),
      );
      await store.load('f-1', false);
      store.startEdit();
      expect(store.editTotalWeight()).toBe(0.6);
    });
  });

  // ── load ─────────────────────────────────────────────────────────────────

  describe('load', () => {
    it('sets loading to true immediately, then false when resolved', async () => {
      let resolveGetById!: (value: ScoringFrameworkDetail) => void;
      mockFrameworksService.getById.mockReturnValue(
        new Promise<ScoringFrameworkDetail>((resolve) => {
          resolveGetById = resolve;
        }),
      );
      const promise = store.load('f-1', false);
      expect(store.loading()).toBe(true);
      resolveGetById(makeFrameworkDetail());
      await promise;
      expect(store.loading()).toBe(false);
    });

    it('sets frameworkId and canModifyFramework', async () => {
      await store.load('f-42', true);
      expect(store.frameworkId()).toBe('f-42');
      expect(store.canModifyFramework()).toBe(true);
    });

    it('calls scoringFrameworksService.getById with the frameworkId', async () => {
      await store.load('f-1', false);
      expect(mockFrameworksService.getById).toHaveBeenCalledWith('f-1');
    });

    it('sets frameworkName, piCodes and metricRows from the response', async () => {
      mockFrameworksService.getById.mockResolvedValue(
        makeFrameworkDetail({
          name: 'My Framework',
          piCodes: ['PI-25.1', 'PI-25.2'],
          metrics: [makeMetricRow({ id: 'r-1' })],
        }),
      );
      await store.load('f-1', false);
      expect(store.frameworkName()).toBe('My Framework');
      expect(store.piCodes()).toEqual(['PI-25.1', 'PI-25.2']);
      expect(store.metricRows()).toEqual([makeMetricRow({ id: 'r-1' })]);
    });

    it('joins piCodes into a comma-separated usage string', async () => {
      mockFrameworksService.getById.mockResolvedValue(
        makeFrameworkDetail({ piCodes: ['PI-25.1', 'PI-25.2'] }),
      );
      await store.load('f-1', false);
      expect(store.usage()).toBe('PI-25.1, PI-25.2');
    });

    it('sets usage to "Unavailable" when the PI codes could not be read', async () => {
      mockFrameworksService.getById.mockResolvedValue(makeFrameworkDetail({ piCodes: null }));
      await store.load('f-1', false);
      expect(store.usage()).toBe('Unavailable');
      expect(store.piCodes()).toBeNull();
    });

    it('sets usage to "None" when piCodes is empty', async () => {
      mockFrameworksService.getById.mockResolvedValue(makeFrameworkDetail({ piCodes: [] }));
      await store.load('f-1', false);
      expect(store.usage()).toBe('None');
    });

    it('sets loading to false even when getById throws', async () => {
      mockFrameworksService.getById.mockRejectedValue(new Error('network error'));
      await expect(store.load('f-1', false)).rejects.toThrow('network error');
      expect(store.loading()).toBe(false);
    });

    it('does not modify frameworkName when getById throws', async () => {
      mockFrameworksService.getById.mockRejectedValue(new Error('network error'));
      await expect(store.load('f-1', false)).rejects.toThrow();
      expect(store.frameworkName()).toBe('');
    });
  });

  // ── startEdit ────────────────────────────────────────────────────────────

  describe('startEdit', () => {
    it('copies frameworkName into editName', async () => {
      mockFrameworksService.getById.mockResolvedValue(makeFrameworkDetail({ name: 'Framework A' }));
      await store.load('f-1', false);
      store.startEdit();
      expect(store.editName()).toBe('Framework A');
    });

    it('copies metricRows into editMetrics as new objects', async () => {
      const row = makeMetricRow({ id: 'r-1', weight: 0.5 });
      mockFrameworksService.getById.mockResolvedValue(makeFrameworkDetail({ metrics: [row] }));
      await store.load('f-1', false);
      store.startEdit();
      expect(store.editMetrics()).toEqual([row]);
      expect(store.editMetrics()[0]).not.toBe(row);
    });

    it('sets isEditing to true', () => {
      store.startEdit();
      expect(store.isEditing()).toBe(true);
    });

    it('mutating editMetrics after startEdit does not affect metricRows', async () => {
      const row = makeMetricRow({ id: 'r-1', weight: 0.5 });
      mockFrameworksService.getById.mockResolvedValue(makeFrameworkDetail({ metrics: [row] }));
      await store.load('f-1', false);
      store.startEdit();
      const event = { target: { value: '0.9' } } as unknown as Event;
      store.onEditWeightChange('r-1', event);
      expect(store.editMetrics()[0].weight).toBe(0.9);
      expect(store.metricRows()[0].weight).toBe(0.5);
    });
  });

  // ── cancelEdit ───────────────────────────────────────────────────────────

  describe('cancelEdit', () => {
    it('sets isEditing to false', () => {
      store.startEdit();
      store.cancelEdit();
      expect(store.isEditing()).toBe(false);
    });
  });

  // ── setEditName ──────────────────────────────────────────────────────────

  describe('setEditName', () => {
    it('updates editName', () => {
      store.setEditName('New Name');
      expect(store.editName()).toBe('New Name');
    });
  });

  // ── onEditWeightChange ───────────────────────────────────────────────────

  describe('onEditWeightChange', () => {
    beforeEach(async () => {
      mockFrameworksService.getById.mockResolvedValue(
        makeFrameworkDetail({
          metrics: [
            makeMetricRow({ id: 'r-1', weight: 0.3 }),
            makeMetricRow({ id: 'r-2', weight: 0.3 }),
          ],
        }),
      );
      await store.load('f-1', false);
      store.startEdit();
    });

    it('updates the weight for the target metric', () => {
      const event = { target: { value: '0.7' } } as unknown as Event;
      store.onEditWeightChange('r-1', event);
      expect(store.editMetrics().find((m) => m.id === 'r-1')?.weight).toBe(0.7);
    });

    it('does not affect other metrics', () => {
      const event = { target: { value: '0.7' } } as unknown as Event;
      store.onEditWeightChange('r-1', event);
      expect(store.editMetrics().find((m) => m.id === 'r-2')?.weight).toBe(0.3);
    });

    it('sets weight to 0 for negative input', () => {
      const event = { target: { value: '-1' } } as unknown as Event;
      store.onEditWeightChange('r-1', event);
      expect(store.editMetrics().find((m) => m.id === 'r-1')?.weight).toBe(0);
    });

    it('sets weight to 0 for non-numeric input', () => {
      const event = { target: { value: 'abc' } } as unknown as Event;
      store.onEditWeightChange('r-1', event);
      expect(store.editMetrics().find((m) => m.id === 'r-1')?.weight).toBe(0);
    });

    it('accepts a weight of exactly 0', () => {
      const event = { target: { value: '0' } } as unknown as Event;
      store.onEditWeightChange('r-1', event);
      expect(store.editMetrics().find((m) => m.id === 'r-1')?.weight).toBe(0);
    });

    it('leaves editMetrics unchanged when the id does not match any metric', () => {
      const before = store.editMetrics();
      const event = { target: { value: '0.9' } } as unknown as Event;
      store.onEditWeightChange('nonexistent', event);
      expect(store.editMetrics()).toEqual(before);
    });
  });

  // ── saveEdit ─────────────────────────────────────────────────────────────

  describe('saveEdit', () => {
    it('shows an error toast and does not save when editName is empty', async () => {
      store.startEdit();
      store.setEditName('');
      await store.saveEdit();
      expect(mockToast.error).toHaveBeenCalledWith('Framework name is required.');
      expect(mockFrameworksService.update).not.toHaveBeenCalled();
    });

    it('shows an error toast and does not save when editName is only whitespace', async () => {
      store.startEdit();
      store.setEditName('   ');
      await store.saveEdit();
      expect(mockToast.error).toHaveBeenCalledWith('Framework name is required.');
      expect(mockFrameworksService.update).not.toHaveBeenCalled();
    });

    it('shows an error toast when total weight is not 1', async () => {
      mockFrameworksService.getById.mockResolvedValue(
        makeFrameworkDetail({ metrics: [makeMetricRow({ id: 'r-1', weight: 0.5 })] }),
      );
      await store.load('f-1', false);
      store.startEdit();
      await store.saveEdit();
      expect(mockToast.error).toHaveBeenCalledWith(
        expect.stringContaining('Weights must sum to 1.00'),
      );
      expect(mockFrameworksService.update).not.toHaveBeenCalled();
    });

    it('does not set saving state when validation fails', async () => {
      store.startEdit();
      store.setEditName('');
      await store.saveEdit();
      expect(store.saving()).toBe(false);
    });

    it('calls service.update with frameworkId, trimmed name and mapped metrics', async () => {
      mockFrameworksService.getById.mockResolvedValue(
        makeFrameworkDetail({
          metrics: [makeMetricRow({ id: 'r-1', configId: 'c-1', weight: 1 })],
        }),
      );
      await store.load('f-1', false);
      store.startEdit();
      store.setEditName('  Updated Name  ');
      await store.saveEdit();
      expect(mockFrameworksService.update).toHaveBeenCalledWith('f-1', 'Updated Name', [
        { metricId: 'c-1', weight: 1 },
      ]);
    });

    it('sets saving to true during the update and false after', async () => {
      let resolveUpdate!: () => void;
      mockFrameworksService.update.mockReturnValue(
        new Promise<void>((resolve) => {
          resolveUpdate = resolve;
        }),
      );
      mockFrameworksService.getById.mockResolvedValue(
        makeFrameworkDetail({ metrics: [makeMetricRow({ id: 'r-1', weight: 1 })] }),
      );
      await store.load('f-1', false);
      store.startEdit();
      const promise = store.saveEdit();
      expect(store.saving()).toBe(true);
      resolveUpdate();
      await promise;
      expect(store.saving()).toBe(false);
    });

    it('updates frameworkName and metricRows and exits edit mode on success', async () => {
      mockFrameworksService.getById.mockResolvedValue(
        makeFrameworkDetail({ metrics: [makeMetricRow({ id: 'r-1', weight: 1 })] }),
      );
      await store.load('f-1', false);
      store.startEdit();
      store.setEditName('Updated Name');
      await store.saveEdit();
      expect(store.frameworkName()).toBe('Updated Name');
      expect(store.metricRows()).toEqual(store.editMetrics());
      expect(store.isEditing()).toBe(false);
    });

    it('shows a success toast on success', async () => {
      mockFrameworksService.getById.mockResolvedValue(
        makeFrameworkDetail({ metrics: [makeMetricRow({ id: 'r-1', weight: 1 })] }),
      );
      await store.load('f-1', false);
      store.startEdit();
      await store.saveEdit();
      expect(mockToast.success).toHaveBeenCalledWith('Framework updated successfully.');
    });

    it('sets saving to false and stays in edit mode when update throws', async () => {
      mockFrameworksService.getById.mockResolvedValue(
        makeFrameworkDetail({ metrics: [makeMetricRow({ id: 'r-1', weight: 1 })] }),
      );
      await store.load('f-1', false);
      store.startEdit();
      mockFrameworksService.update.mockRejectedValue(new Error('network error'));
      await store.saveEdit();
      expect(store.saving()).toBe(false);
      expect(store.isEditing()).toBe(true);
    });

    it('does not show a success toast when update throws', async () => {
      mockFrameworksService.getById.mockResolvedValue(
        makeFrameworkDetail({ metrics: [makeMetricRow({ id: 'r-1', weight: 1 })] }),
      );
      await store.load('f-1', false);
      store.startEdit();
      mockFrameworksService.update.mockRejectedValue(new Error('network error'));
      await store.saveEdit();
      expect(mockToast.success).not.toHaveBeenCalled();
    });
  });
});
