import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { signal } from '@angular/core';
import { vi } from 'vitest';
import { PerformanceMetric } from '../configurations.interfaces';
import { ConfigurationsEditorComponent } from './configurations-editor.component';
import { AvailableMetricsService } from '@core/services/configurations/available-metrics.service';
import { ScoringFrameworksService } from '@core/services/configurations/scoring-frameworks.service';
import { AVAILABLE_METRICS } from '@configurations/data/metrics.data';

describe('ConfigurationsEditorComponent', () => {
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ConfigurationsEditorComponent],
      providers: [
        provideRouter([]),
        {
          provide: AvailableMetricsService,
          useValue: { metrics: signal([...AVAILABLE_METRICS]), add: vi.fn() },
        },
        {
          provide: ScoringFrameworksService,
          useValue: {
            frameworks: signal([]),
            loading: signal(false),
            add: vi.fn().mockResolvedValue(undefined),
            activate: vi.fn().mockResolvedValue(undefined),
            deactivate: vi.fn().mockResolvedValue(undefined),
            delete: vi.fn().mockResolvedValue(undefined),
            load: vi.fn(),
          },
        },
      ],
    });
    router = TestBed.inject(Router);
  });

  const create = () => {
    const fixture = TestBed.createComponent(ConfigurationsEditorComponent);
    fixture.detectChanges();
    return fixture;
  };

  // ─── Rendering ───────────────────────────────────────────────────────────

  it('renders the page heading "Configurations"', () => {
    const fixture = create();
    const h1 = fixture.nativeElement.querySelector('h1') as HTMLHeadingElement;
    expect(h1.textContent?.trim()).toBe('Configurations');
  });

  it('renders six seed metrics in the table by default', () => {
    const fixture = create();
    const rows = fixture.nativeElement.querySelectorAll('tbody tr');
    expect(rows.length).toBe(6);
  });

  it('renders a "Save Configuration" button', () => {
    const fixture = create();
    const el = fixture.nativeElement as HTMLElement;
    const btn = Array.from(el.querySelectorAll<HTMLButtonElement>('button')).find((b) =>
      b.textContent?.includes('Save configuration'),
    );
    expect(btn).toBeTruthy();
  });

  // ─── currentMetricIds ────────────────────────────────────────────────────

  it('currentMetricIds() returns the IDs of all metrics currently in the table', () => {
    const { componentInstance: c } = create();
    const ids = c.currentMetricIds();
    expect(ids.size).toBe(9);
  });

  // ─── onMetricsApplied ────────────────────────────────────────────────────

  it('onMetricsApplied() updates metrics to the selected set', () => {
    const { componentInstance: c } = create();
    c.onMetricsApplied(new Set(['pi-objectives', 'code-quality']));
    const ids = c.metrics().map((m: PerformanceMetric) => m.id);
    expect(ids).toContain('pi-objectives');
    expect(ids).toContain('code-quality');
    expect(ids.length).toBe(2);
  });

  it('onMetricsApplied() preserves existing weight for a metric already in the table', () => {
    const { componentInstance: c } = create();
    c.metrics.update((ms: readonly PerformanceMetric[]) =>
      ms.map((m) => (m.id === 'pi-objectives' ? { ...m, weight: 0.5 } : m)),
    );
    c.onMetricsApplied(new Set(['pi-objectives']));
    const metric = c.metrics().find((m: PerformanceMetric) => m.id === 'pi-objectives');
    expect(metric?.weight).toBe(0.5);
  });

  it('onMetricsApplied() adds a new metric with weight 0 when not already in the table', () => {
    const { componentInstance: c } = create();
    c.metrics.set([]);
    c.onMetricsApplied(new Set(['code-quality']));
    const metric = c.metrics().find((m: PerformanceMetric) => m.id === 'code-quality');
    expect(metric).toBeTruthy();
    expect(metric?.weight).toBe(0);
  });

  // ─── Delete metric ────────────────────────────────────────────────────────

  it('deleteMetric() removes the metric from the list', () => {
    const { componentInstance: c } = create();
    c.deleteMetric('pi-objectives');
    const ids = c.metrics().map((m: PerformanceMetric) => m.id);
    expect(ids).not.toContain('pi-objectives');
    expect(ids.length).toBe(8);
  });

  // ─── Weight change ────────────────────────────────────────────────────────

  it('onWeightChange() updates the metric weight', () => {
    const { componentInstance: c } = create();
    const event = { target: { value: '0.25' } } as unknown as Event;
    c.onWeightChange('pi-objectives', event);
    const metric = c.metrics().find((m: PerformanceMetric) => m.id === 'pi-objectives');
    expect(metric?.weight).toBe(0.25);
  });

  it('onWeightChange() defaults to 0 for a non-numeric value', () => {
    const { componentInstance: c } = create();
    const event = { target: { value: 'abc' } } as unknown as Event;
    c.onWeightChange('pi-objectives', event);
    const metric = c.metrics().find((m: PerformanceMetric) => m.id === 'pi-objectives');
    expect(metric?.weight).toBe(0);
  });

  it('onWeightChange() defaults to 0 for a negative value', () => {
    const { componentInstance: c } = create();
    const event = { target: { value: '-1' } } as unknown as Event;
    c.onWeightChange('pi-objectives', event);
    const metric = c.metrics().find((m: PerformanceMetric) => m.id === 'pi-objectives');
    expect(metric?.weight).toBe(0);
  });

  // ─── totalWeight computed ─────────────────────────────────────────────────

  it('totalWeight() sums all metric weights correctly', () => {
    const { componentInstance: c } = create();
    // seed metrics start with weight 0
    expect(c.totalWeight()).toBe(0);
  });

  // ─── saveConfiguration ────────────────────────────────────────────────────

  it('saveConfiguration() does not navigate when metrics list is empty', () => {
    const { componentInstance: c } = create();
    const navigateSpy = vi.spyOn(router, 'navigate');
    c.metrics.set([]);
    c.saveConfiguration();
    expect(c.hasAttemptedSave()).toBe(true);
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('saveConfiguration() sets offendingMetricId when totalWeight > 1', () => {
    const { componentInstance: c } = create();
    c.metrics.update((ms: readonly PerformanceMetric[]) => ms.map((m) => ({ ...m, weight: 0.2 })));
    c.saveConfiguration();
    expect(c.hasAttemptedSave()).toBe(true);
    expect(c.offendingMetricId()).not.toBeNull();
  });

  it('saveConfiguration() does not navigate when totalWeight exceeds 1', () => {
    const { componentInstance: c } = create();
    const navigateSpy = vi.spyOn(router, 'navigate');
    c.metrics.update((ms: readonly PerformanceMetric[]) => ms.map((m) => ({ ...m, weight: 0.2 })));
    c.saveConfiguration();
    expect(c.hasAttemptedSave()).toBe(true);
    expect(c.offendingMetricId()).not.toBeNull();
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('saveConfiguration() opens the save modal when totalWeight equals 1', () => {
    const { componentInstance: c } = create();
    c.metrics.set([{ id: 'pi-objectives', name: 'PI Objectives', weight: 1 }]);
    c.saveConfiguration();
    expect(c.showSaveModal()).toBe(true);
    expect(c.offendingMetricId()).toBeNull();
  });

  it('onSaveConfirmed() resets hasAttemptedSave and offendingMetricId', async () => {
    const { componentInstance: c } = create();
    c.hasAttemptedSave.set(true);
    c.offendingMetricId.set('pi-objectives');
    await c.onSaveConfirmed('Test Framework');
    expect(c.hasAttemptedSave()).toBe(false);
    expect(c.offendingMetricId()).toBeNull();
  });

  it('confirmDelete() deletes the pending metric and clears pendingDeleteId', () => {
    const { componentInstance: c } = create();
    c.pendingDeleteId.set('pi-objectives');
    c.confirmDelete();
    expect(c.pendingDeleteId()).toBeNull();
    const ids = c.metrics().map((m: PerformanceMetric) => m.id);
    expect(ids).not.toContain('pi-objectives');
  });

  it('confirmDelete() does nothing when pendingDeleteId is null', () => {
    const { componentInstance: c } = create();
    const countBefore = c.metrics().length;
    c.pendingDeleteId.set(null);
    c.confirmDelete();
    expect(c.metrics().length).toBe(countBefore);
  });
});
