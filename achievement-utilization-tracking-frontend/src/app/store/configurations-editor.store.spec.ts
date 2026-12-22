import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { ConfigurationsEditorStore } from './configurations-editor.store';
import { GlobalMetricsService } from '@core/services/configurations/global-metrics.service';
import { ScoringFrameworksService } from '@core/services/configurations/scoring-frameworks.service';
import { ToastService } from '@core/services/toast/toast.service';
import type { GlobalMetric } from '@core/types/configuration.types';

const makeGlobalMetric = (overrides: Partial<GlobalMetric> = {}): GlobalMetric => ({
  id: 'm-1',
  name: 'Quality',
  status: 'Active',
  ...overrides,
});

describe('ConfigurationsEditorStore', () => {
  let store: InstanceType<typeof ConfigurationsEditorStore>;
  let mockGlobalMetricsService: {
    metrics: ReturnType<typeof signal<readonly GlobalMetric[]>>;
    activeMetrics: ReturnType<typeof signal<readonly GlobalMetric[]>>;
    requiredMetrics: ReturnType<typeof signal<readonly GlobalMetric[]>>;
    updateLocalName: ReturnType<typeof vi.fn>;
    load: ReturnType<typeof vi.fn>;
  };
  let mockFrameworksService: {
    add: ReturnType<typeof vi.fn>;
    getMetrics: ReturnType<typeof vi.fn>;
  };
  let mockToast: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    mockGlobalMetricsService = {
      metrics: signal<readonly GlobalMetric[]>([]),
      activeMetrics: signal<readonly GlobalMetric[]>([]),
      requiredMetrics: signal<readonly GlobalMetric[]>([]),
      updateLocalName: vi.fn(),
      load: vi.fn(),
    };
    mockFrameworksService = {
      add: vi.fn().mockResolvedValue(undefined),
      getMetrics: vi.fn().mockResolvedValue([]),
    };
    mockToast = { success: vi.fn(), error: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        ConfigurationsEditorStore,
        provideRouter([]),
        { provide: GlobalMetricsService, useValue: mockGlobalMetricsService },
        { provide: ScoringFrameworksService, useValue: mockFrameworksService },
        { provide: ToastService, useValue: mockToast },
      ],
    });
    store = TestBed.inject(ConfigurationsEditorStore);
  });

  afterEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  // ── Initial state ─────────────────────────────────────────────────────────

  describe('loadForDuplicate', () => {
    it('fills the editor with the copied framework metrics and weights', async () => {
      mockFrameworksService.getMetrics.mockResolvedValue([
        { id: 'm-1', configId: 'c-1', name: 'PI Objectives', weight: 0.6 },
        { id: 'm-2', configId: 'c-2', name: 'Quality', weight: 0.4 },
      ]);

      await store.loadForDuplicate('fw-1');

      expect(mockFrameworksService.getMetrics).toHaveBeenCalledWith('fw-1');
      expect(store.metrics()).toEqual([
        { id: 'm-1', name: 'PI Objectives', weight: 0.6 },
        { id: 'm-2', name: 'Quality', weight: 0.4 },
      ]);
      expect(store.loadingDuplicate()).toBe(false);
    });

    it('reports a failure and stops loading', async () => {
      mockFrameworksService.getMetrics.mockRejectedValue(new Error('network'));

      await store.loadForDuplicate('fw-1');

      expect(mockToast.error).toHaveBeenCalledWith('Failed to load framework for duplication.');
      expect(store.loadingDuplicate()).toBe(false);
    });
  });

  it('initialises with an empty metrics list', () => {
    expect(store.metrics()).toEqual([]);
  });

  it('refetches from GlobalMetricsService on init, so revisiting the page is never stale', () => {
    expect(mockGlobalMetricsService.load).toHaveBeenCalledOnce();
  });

  it('initialises hasAttemptedSave as false', () => {
    expect(store.hasAttemptedSave()).toBe(false);
  });

  it('initialises pendingDeleteId as null', () => {
    expect(store.pendingDeleteId()).toBeNull();
  });

  it('initialises showSaveModal as false', () => {
    expect(store.showSaveModal()).toBe(false);
  });

  it('initialises currentPage as 1', () => {
    expect(store.currentPage()).toBe(1);
  });

  it('initialises totalWeight as 0', () => {
    expect(store.totalWeight()).toBe(0);
  });

  it('initialises totalPages as 1', () => {
    expect(store.totalPages()).toBe(1);
  });

  it('initialises paginatedMetrics as empty', () => {
    expect(store.paginatedMetrics()).toEqual([]);
  });

  it('initialises currentMetricIds as an empty Set', () => {
    expect(store.currentMetricIds().size).toBe(0);
  });

  // ── availableToAdd computed ───────────────────────────────────────────────

  it('availableToAdd returns the metrics from the active pool', () => {
    mockGlobalMetricsService.activeMetrics.set([
      makeGlobalMetric({ id: 'm-1', status: 'Active' }),
      makeGlobalMetric({ id: 'm-2', status: 'Active' }),
    ]);
    expect(store.availableToAdd().length).toBe(2);
    expect(store.availableToAdd().map((m) => m.id)).toEqual(['m-1', 'm-2']);
  });

  it('availableToAdd returns empty when the active pool is empty', () => {
    expect(store.availableToAdd()).toEqual([]);
  });

  it('availableToAdd disables metrics that are in requiredMetrics regardless of name', () => {
    mockGlobalMetricsService.requiredMetrics.set([
      makeGlobalMetric({ id: 'm-1', name: 'PI Objectives', status: 'Active' }),
    ]);
    mockGlobalMetricsService.activeMetrics.set([
      makeGlobalMetric({ id: 'm-1', name: 'PI Objectives', status: 'Active' }),
      makeGlobalMetric({ id: 'm-2', name: 'Quality', status: 'Active' }),
    ]);
    expect(store.availableToAdd().find((m) => m.id === 'm-1')?.disabled).toBe(true);
    expect(store.availableToAdd().find((m) => m.id === 'm-2')?.disabled).toBe(false);
  });

  // ── requiredMetrics auto-seeding ──────────────────────────────────────────

  it('auto-seeds required metrics even when they are absent from the paginated metrics list', () => {
    // Simulates the dev bug: required metrics come from a dedicated source and can be
    // present even when the general (paginated) metrics list does not include them.
    mockGlobalMetricsService.activeMetrics.set([makeGlobalMetric({ id: 'm-2', status: 'Active' })]);
    mockGlobalMetricsService.requiredMetrics.set([
      makeGlobalMetric({ id: 'req-1', name: 'PI Objectives', status: 'Active' }),
      makeGlobalMetric({ id: 'req-2', name: 'Stakeholders Satisfaction', status: 'Active' }),
    ]);
    TestBed.flushEffects();
    expect(store.metrics().map((m) => m.id)).toEqual(expect.arrayContaining(['req-1', 'req-2']));
  });

  // ── onMetricsApplied ──────────────────────────────────────────────────────

  it('onMetricsApplied adds Active metrics from the ids set', () => {
    mockGlobalMetricsService.activeMetrics.set([
      makeGlobalMetric({ id: 'm-1', name: 'Quality', status: 'Active' }),
      makeGlobalMetric({ id: 'm-2', name: 'Delivery', status: 'Active' }),
    ]);
    store.onMetricsApplied(new Set(['m-1', 'm-2']));
    expect(store.metrics().length).toBe(2);
  });

  it('onMetricsApplied assigns weight 0 to new metrics', () => {
    mockGlobalMetricsService.activeMetrics.set([makeGlobalMetric({ id: 'm-1', status: 'Active' })]);
    store.onMetricsApplied(new Set(['m-1']));
    expect(store.metrics()[0].weight).toBe(0);
  });

  it('onMetricsApplied preserves weight for metrics already in state', () => {
    mockGlobalMetricsService.activeMetrics.set([makeGlobalMetric({ id: 'm-1', status: 'Active' })]);
    store.onMetricsApplied(new Set(['m-1']));

    // simulate weight change then re-apply
    const event = { target: { value: '0.5' } } as unknown as Event;
    store.onWeightChange('m-1', event);
    store.onMetricsApplied(new Set(['m-1']));

    expect(store.metrics()[0].weight).toBe(0.5);
  });

  it('onMetricsApplied resets currentPage to 1', () => {
    store.goToPage(3);
    mockGlobalMetricsService.activeMetrics.set([makeGlobalMetric({ id: 'm-1', status: 'Active' })]);
    store.onMetricsApplied(new Set(['m-1']));
    expect(store.currentPage()).toBe(1);
  });

  it('onMetricsApplied excludes ids not in the set', () => {
    mockGlobalMetricsService.activeMetrics.set([
      makeGlobalMetric({ id: 'm-1', status: 'Active' }),
      makeGlobalMetric({ id: 'm-2', status: 'Active' }),
    ]);
    store.onMetricsApplied(new Set(['m-1']));
    expect(store.metrics().length).toBe(1);
    expect(store.metrics()[0].id).toBe('m-1');
  });

  // ── openDeleteConfirm / cancelDelete ──────────────────────────────────────

  it('openDeleteConfirm sets pendingDeleteId', () => {
    store.openDeleteConfirm('m-1');
    expect(store.pendingDeleteId()).toBe('m-1');
  });

  it('cancelDelete clears pendingDeleteId', () => {
    store.openDeleteConfirm('m-1');
    store.cancelDelete();
    expect(store.pendingDeleteId()).toBeNull();
  });

  // ── confirmDelete ─────────────────────────────────────────────────────────

  it('confirmDelete removes the metric when pendingDeleteId is set', () => {
    mockGlobalMetricsService.activeMetrics.set([makeGlobalMetric({ id: 'm-1', status: 'Active' })]);
    store.onMetricsApplied(new Set(['m-1']));
    store.openDeleteConfirm('m-1');
    store.confirmDelete();
    expect(store.metrics().length).toBe(0);
  });

  it('confirmDelete clears pendingDeleteId after removal', () => {
    mockGlobalMetricsService.activeMetrics.set([makeGlobalMetric({ id: 'm-1', status: 'Active' })]);
    store.onMetricsApplied(new Set(['m-1']));
    store.openDeleteConfirm('m-1');
    store.confirmDelete();
    expect(store.pendingDeleteId()).toBeNull();
  });

  it('confirmDelete shows success toast when metric is removed', () => {
    mockGlobalMetricsService.activeMetrics.set([makeGlobalMetric({ id: 'm-1', status: 'Active' })]);
    store.onMetricsApplied(new Set(['m-1']));
    store.openDeleteConfirm('m-1');
    store.confirmDelete();
    expect(mockToast.success).toHaveBeenCalledWith('Metric removed from framework');
  });

  it('confirmDelete resets currentPage to 1 after removal', () => {
    mockGlobalMetricsService.activeMetrics.set([makeGlobalMetric({ id: 'm-1', status: 'Active' })]);
    store.onMetricsApplied(new Set(['m-1']));
    store.goToPage(2);
    store.openDeleteConfirm('m-1');
    store.confirmDelete();
    expect(store.currentPage()).toBe(1);
  });

  it('confirmDelete with no pendingDeleteId only clears the id', () => {
    // pendingDeleteId is null — should not call toast
    store.confirmDelete();
    expect(mockToast.success).not.toHaveBeenCalled();
    expect(store.pendingDeleteId()).toBeNull();
  });

  // ── onWeightChange ────────────────────────────────────────────────────────

  it('onWeightChange updates the weight for the target metric', () => {
    mockGlobalMetricsService.activeMetrics.set([makeGlobalMetric({ id: 'm-1', status: 'Active' })]);
    store.onMetricsApplied(new Set(['m-1']));
    const event = { target: { value: '0.6' } } as unknown as Event;
    store.onWeightChange('m-1', event);
    expect(store.metrics()[0].weight).toBe(0.6);
  });

  it('onWeightChange sets weight to 0 for negative input', () => {
    mockGlobalMetricsService.activeMetrics.set([makeGlobalMetric({ id: 'm-1', status: 'Active' })]);
    store.onMetricsApplied(new Set(['m-1']));
    const event = { target: { value: '-0.5' } } as unknown as Event;
    store.onWeightChange('m-1', event);
    expect(store.metrics()[0].weight).toBe(0);
  });

  it('onWeightChange sets weight to 0 for non-numeric input', () => {
    mockGlobalMetricsService.activeMetrics.set([makeGlobalMetric({ id: 'm-1', status: 'Active' })]);
    store.onMetricsApplied(new Set(['m-1']));
    const event = { target: { value: 'abc' } } as unknown as Event;
    store.onWeightChange('m-1', event);
    expect(store.metrics()[0].weight).toBe(0);
  });

  it('onWeightChange does not affect other metrics', () => {
    mockGlobalMetricsService.activeMetrics.set([
      makeGlobalMetric({ id: 'm-1', status: 'Active' }),
      makeGlobalMetric({ id: 'm-2', name: 'Delivery', status: 'Active' }),
    ]);
    store.onMetricsApplied(new Set(['m-1', 'm-2']));
    const event = { target: { value: '0.4' } } as unknown as Event;
    store.onWeightChange('m-1', event);
    expect(store.metrics().find((m) => m.id === 'm-2')?.weight).toBe(0);
  });

  // ── totalWeight computed ──────────────────────────────────────────────────

  it('totalWeight sums all metric weights', () => {
    mockGlobalMetricsService.activeMetrics.set([
      makeGlobalMetric({ id: 'm-1', status: 'Active' }),
      makeGlobalMetric({ id: 'm-2', name: 'Delivery', status: 'Active' }),
    ]);
    store.onMetricsApplied(new Set(['m-1', 'm-2']));
    store.onWeightChange('m-1', { target: { value: '0.6' } } as unknown as Event);
    store.onWeightChange('m-2', { target: { value: '0.4' } } as unknown as Event);
    expect(store.totalWeight()).toBe(1);
  });

  // ── weightExceedsLimit computed ───────────────────────────────────────────

  it('weightExceedsLimit is false when total weight is 0', () => {
    expect(store.weightExceedsLimit()).toBe(false);
  });

  it('weightExceedsLimit is false when total weight equals 1', () => {
    mockGlobalMetricsService.activeMetrics.set([makeGlobalMetric({ id: 'm-1', status: 'Active' })]);
    store.onMetricsApplied(new Set(['m-1']));
    store.onWeightChange('m-1', { target: { value: '1' } } as unknown as Event);
    expect(store.weightExceedsLimit()).toBe(false);
  });

  it('weightExceedsLimit is true when total weight exceeds 1', () => {
    mockGlobalMetricsService.activeMetrics.set([
      makeGlobalMetric({ id: 'm-1', status: 'Active' }),
      makeGlobalMetric({ id: 'm-2', name: 'Delivery', status: 'Active' }),
    ]);
    store.onMetricsApplied(new Set(['m-1', 'm-2']));
    store.onWeightChange('m-1', { target: { value: '0.8' } } as unknown as Event);
    store.onWeightChange('m-2', { target: { value: '0.5' } } as unknown as Event);
    expect(store.weightExceedsLimit()).toBe(true);
  });

  it('weightExceedsLimit reverts to false when weight is corrected back within the limit', () => {
    mockGlobalMetricsService.activeMetrics.set([
      makeGlobalMetric({ id: 'm-1', status: 'Active' }),
      makeGlobalMetric({ id: 'm-2', name: 'Delivery', status: 'Active' }),
    ]);
    store.onMetricsApplied(new Set(['m-1', 'm-2']));
    store.onWeightChange('m-1', { target: { value: '0.8' } } as unknown as Event);
    store.onWeightChange('m-2', { target: { value: '0.5' } } as unknown as Event);
    expect(store.weightExceedsLimit()).toBe(true);
    store.onWeightChange('m-2', { target: { value: '0.2' } } as unknown as Event);
    expect(store.weightExceedsLimit()).toBe(false);
  });

  // ── saveConfiguration ─────────────────────────────────────────────────────

  it('saveConfiguration sets hasAttemptedSave to true', () => {
    store.saveConfiguration();
    expect(store.hasAttemptedSave()).toBe(true);
  });

  it('saveConfiguration shows error toast when metrics list is empty', () => {
    store.saveConfiguration();
    expect(mockToast.error).toHaveBeenCalledWith('Add at least one metric before saving.');
  });

  it('saveConfiguration shows error toast when total weight is not 1', () => {
    mockGlobalMetricsService.activeMetrics.set([makeGlobalMetric({ id: 'm-1', status: 'Active' })]);
    store.onMetricsApplied(new Set(['m-1']));
    // weight is 0, not 1
    store.saveConfiguration();
    expect(mockToast.error).toHaveBeenCalledWith(
      expect.stringContaining('Weights must sum to 1.00'),
    );
  });

  it('saveConfiguration opens save modal when total weight is exactly 1', () => {
    mockGlobalMetricsService.activeMetrics.set([makeGlobalMetric({ id: 'm-1', status: 'Active' })]);
    store.onMetricsApplied(new Set(['m-1']));
    store.onWeightChange('m-1', { target: { value: '1' } } as unknown as Event);
    store.saveConfiguration();
    expect(store.showSaveModal()).toBe(true);
  });

  // ── closeSaveModal ────────────────────────────────────────────────────────

  it('closeSaveModal sets showSaveModal to false', () => {
    mockGlobalMetricsService.activeMetrics.set([makeGlobalMetric({ id: 'm-1', status: 'Active' })]);
    store.onMetricsApplied(new Set(['m-1']));
    store.onWeightChange('m-1', { target: { value: '1' } } as unknown as Event);
    store.saveConfiguration();
    store.closeSaveModal();
    expect(store.showSaveModal()).toBe(false);
  });

  // ── onSaveConfirmed ───────────────────────────────────────────────────────

  it('onSaveConfirmed calls frameworksService.add with name and weights', async () => {
    mockGlobalMetricsService.activeMetrics.set([makeGlobalMetric({ id: 'm-1', status: 'Active' })]);
    store.onMetricsApplied(new Set(['m-1']));
    store.onWeightChange('m-1', { target: { value: '1' } } as unknown as Event);
    await store.onSaveConfirmed('My Framework');
    expect(mockFrameworksService.add).toHaveBeenCalledWith('My Framework', { 'm-1': 1 });
  });

  it('onSaveConfirmed shows success toast on save', async () => {
    mockGlobalMetricsService.activeMetrics.set([makeGlobalMetric({ id: 'm-1', status: 'Active' })]);
    store.onMetricsApplied(new Set(['m-1']));
    store.onWeightChange('m-1', { target: { value: '1' } } as unknown as Event);
    await store.onSaveConfirmed('My Framework');
    expect(mockToast.success).toHaveBeenCalledWith('Framework saved successfully');
  });

  it('onSaveConfirmed resets state on success', async () => {
    mockGlobalMetricsService.activeMetrics.set([makeGlobalMetric({ id: 'm-1', status: 'Active' })]);
    store.onMetricsApplied(new Set(['m-1']));
    store.onWeightChange('m-1', { target: { value: '1' } } as unknown as Event);
    store.saveConfiguration(); // sets hasAttemptedSave = true, showSaveModal = true
    await store.onSaveConfirmed('My Framework');
    expect(store.showSaveModal()).toBe(false);
    expect(store.hasAttemptedSave()).toBe(false);
  });

  it('onSaveConfirmed shows error toast when service throws', async () => {
    mockFrameworksService.add.mockRejectedValue(new Error('network error'));
    mockGlobalMetricsService.activeMetrics.set([makeGlobalMetric({ id: 'm-1', status: 'Active' })]);
    store.onMetricsApplied(new Set(['m-1']));
    await store.onSaveConfirmed('My Framework');
    expect(mockToast.error).toHaveBeenCalledWith('Failed to save framework.');
  });

  // ── Pagination ────────────────────────────────────────────────────────────

  it('goToPage sets currentPage', () => {
    store.goToPage(3);
    expect(store.currentPage()).toBe(3);
  });

  it('nextPage increments currentPage', () => {
    // populate enough metrics to have more than one page
    const manyMetrics = Array.from({ length: 11 }, (_, i) =>
      makeGlobalMetric({ id: `m-${i + 1}`, name: `Metric ${i + 1}`, status: 'Active' }),
    );
    mockGlobalMetricsService.activeMetrics.set(manyMetrics);
    store.onMetricsApplied(new Set(manyMetrics.map((m) => m.id)));
    store.nextPage();
    expect(store.currentPage()).toBe(2);
  });

  it('nextPage does not exceed totalPages', () => {
    store.goToPage(1);
    store.nextPage();
    // With 0 metrics totalPages=1, so currentPage stays at 1
    expect(store.currentPage()).toBe(1);
  });

  it('prevPage decrements currentPage', () => {
    const manyMetrics = Array.from({ length: 11 }, (_, i) =>
      makeGlobalMetric({ id: `m-${i + 1}`, name: `Metric ${i + 1}`, status: 'Active' }),
    );
    mockGlobalMetricsService.activeMetrics.set(manyMetrics);
    store.onMetricsApplied(new Set(manyMetrics.map((m) => m.id)));
    store.goToPage(2);
    store.prevPage();
    expect(store.currentPage()).toBe(1);
  });

  it('prevPage does not go below 1', () => {
    store.goToPage(1);
    store.prevPage();
    expect(store.currentPage()).toBe(1);
  });

  it('paginatedMetrics returns up to 10 metrics per page', () => {
    const manyMetrics = Array.from({ length: 15 }, (_, i) =>
      makeGlobalMetric({ id: `m-${i + 1}`, name: `Metric ${i + 1}`, status: 'Active' }),
    );
    mockGlobalMetricsService.activeMetrics.set(manyMetrics);
    store.onMetricsApplied(new Set(manyMetrics.map((m) => m.id)));
    expect(store.paginatedMetrics().length).toBe(10);
  });

  it('paginatedMetrics returns remaining metrics on the last page', () => {
    const manyMetrics = Array.from({ length: 15 }, (_, i) =>
      makeGlobalMetric({ id: `m-${i + 1}`, name: `Metric ${i + 1}`, status: 'Active' }),
    );
    mockGlobalMetricsService.activeMetrics.set(manyMetrics);
    store.onMetricsApplied(new Set(manyMetrics.map((m) => m.id)));
    store.goToPage(2);
    expect(store.paginatedMetrics().length).toBe(5);
  });

  it('totalPages is 2 for 11 metrics', () => {
    const manyMetrics = Array.from({ length: 11 }, (_, i) =>
      makeGlobalMetric({ id: `m-${i + 1}`, name: `Metric ${i + 1}`, status: 'Active' }),
    );
    mockGlobalMetricsService.activeMetrics.set(manyMetrics);
    store.onMetricsApplied(new Set(manyMetrics.map((m) => m.id)));
    expect(store.totalPages()).toBe(2);
  });

  // ── currentMetricIds computed ─────────────────────────────────────────────

  it('currentMetricIds reflects the ids of current metrics', () => {
    mockGlobalMetricsService.activeMetrics.set([
      makeGlobalMetric({ id: 'm-1', status: 'Active' }),
      makeGlobalMetric({ id: 'm-2', name: 'Delivery', status: 'Active' }),
    ]);
    store.onMetricsApplied(new Set(['m-1', 'm-2']));
    expect(store.currentMetricIds().has('m-1')).toBe(true);
    expect(store.currentMetricIds().has('m-2')).toBe(true);
  });
});
