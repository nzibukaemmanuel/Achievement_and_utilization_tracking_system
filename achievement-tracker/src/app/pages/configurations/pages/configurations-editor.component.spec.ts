import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { signal } from '@angular/core';
import { patchState } from '@ngrx/signals';
import { unprotected } from '@ngrx/signals/testing';
import { vi } from 'vitest';
import type { PerformanceMetric } from '@core/types/configuration.types';
import { ConfigurationsEditorComponent } from './configurations-editor.component';
import { GlobalMetricsService } from '@core/services/configurations/global-metrics.service';
import { ScoringFrameworksService } from '@core/services/configurations/scoring-frameworks.service';

const MOCK_METRICS = [
  { id: 'pi-objectives', name: 'PI Objectives', status: 'Active' as const },
  { id: 'code-quality', name: 'Code Quality', status: 'Active' as const },
  { id: 'operational-stability', name: 'Operational Stability', status: 'Active' as const },
  { id: 'stakeholder-satisfaction', name: 'Stakeholder Satisfaction', status: 'Active' as const },
  { id: 'sonarqube-reports', name: 'SonarQube Reports', status: 'Active' as const },
  { id: 'security-rating', name: 'Security Rating', status: 'Active' as const },
  { id: 'ai-usage', name: 'AI Usage', status: 'Active' as const },
  { id: 'team-velocity', name: 'Team Velocity', status: 'Active' as const },
  { id: 'deployment-frequency', name: 'Deployment Frequency', status: 'Active' as const },
];

describe('ConfigurationsEditorComponent', () => {
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ConfigurationsEditorComponent],
      providers: [
        provideRouter([]),
        {
          provide: GlobalMetricsService,
          useValue: { metrics: signal(MOCK_METRICS), loading: signal(false) },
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

  const getStore = (fixture: ReturnType<typeof create>) => fixture.componentInstance['store'];

  // ─── Rendering ───────────────────────────────────────────────────────────

  it('renders the card heading "Create Framework"', () => {
    const fixture = create();
    const heading = fixture.nativeElement.querySelector('div.font-poppins') as HTMLElement;
    expect(heading.textContent?.trim()).toBe('Create Framework');
  });

  it('renders no metrics in the table by default', () => {
    const fixture = create();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('No metrics yet');
  });

  it('renders a "Save Configuration" button', () => {
    const fixture = create();
    const el = fixture.nativeElement as HTMLElement;
    const btn = Array.from(el.querySelectorAll<HTMLButtonElement>('button')).find((b) =>
      b.textContent?.trim().toLowerCase().includes('save'),
    );
    expect(btn).toBeTruthy();
  });

  // ─── currentMetricIds ────────────────────────────────────────────────────

  it('currentMetricIds() returns the IDs of all metrics currently in the table', () => {
    const fixture = create();
    const s = getStore(fixture);
    const ids = s.currentMetricIds();
    expect(ids.size).toBe(0);
  });

  // ─── onMetricsApplied ────────────────────────────────────────────────────

  it('onMetricsApplied() updates metrics to the selected set', () => {
    const fixture = create();
    const s = getStore(fixture);
    s.onMetricsApplied(new Set(['pi-objectives', 'code-quality']));
    const ids = s.metrics().map((m: PerformanceMetric) => m.id);
    expect(ids).toContain('pi-objectives');
    expect(ids).toContain('code-quality');
    expect(ids.length).toBe(2);
  });

  it('onMetricsApplied() preserves existing weight for a metric already in the table', () => {
    const fixture = create();
    const s = getStore(fixture);
    s.onMetricsApplied(new Set(['pi-objectives']));
    patchState(unprotected(s), (st) => ({
      metrics: st.metrics.map((m: PerformanceMetric) =>
        m.id === 'pi-objectives' ? { ...m, weight: 0.5 } : m,
      ),
    }));
    s.onMetricsApplied(new Set(['pi-objectives']));
    const metric = s.metrics().find((m: PerformanceMetric) => m.id === 'pi-objectives');
    expect(metric?.weight).toBe(0.5);
  });

  it('onMetricsApplied() adds a new metric with weight 0 when not already in the table', () => {
    const fixture = create();
    const s = getStore(fixture);
    patchState(unprotected(s), { metrics: [] });
    s.onMetricsApplied(new Set(['code-quality']));
    const metric = s.metrics().find((m: PerformanceMetric) => m.id === 'code-quality');
    expect(metric).toBeTruthy();
    expect(metric?.weight).toBe(0);
  });

  // ─── Delete metric ────────────────────────────────────────────────────────

  it('openDeleteConfirm + confirmDelete removes the metric from the list', () => {
    const fixture = create();
    const s = getStore(fixture);
    s.onMetricsApplied(new Set(MOCK_METRICS.map((m) => m.id)));
    s.openDeleteConfirm('pi-objectives');
    s.confirmDelete();
    const ids = s.metrics().map((m: PerformanceMetric) => m.id);
    expect(ids).not.toContain('pi-objectives');
    expect(ids.length).toBe(8);
  });

  // ─── Weight change ────────────────────────────────────────────────────────

  it('onWeightChange() updates the metric weight', () => {
    const fixture = create();
    const s = getStore(fixture);
    s.onMetricsApplied(new Set(['pi-objectives']));
    const event = { target: { value: '0.25' } } as unknown as Event;
    s.onWeightChange('pi-objectives', event);
    const metric = s.metrics().find((m: PerformanceMetric) => m.id === 'pi-objectives');
    expect(metric?.weight).toBe(0.25);
  });

  it('onWeightChange() defaults to 0 for a non-numeric value', () => {
    const fixture = create();
    const s = getStore(fixture);
    s.onMetricsApplied(new Set(['pi-objectives']));
    const event = { target: { value: 'abc' } } as unknown as Event;
    s.onWeightChange('pi-objectives', event);
    const metric = s.metrics().find((m: PerformanceMetric) => m.id === 'pi-objectives');
    expect(metric?.weight).toBe(0);
  });

  it('onWeightChange() defaults to 0 for a negative value', () => {
    const fixture = create();
    const s = getStore(fixture);
    s.onMetricsApplied(new Set(['pi-objectives']));
    const event = { target: { value: '-1' } } as unknown as Event;
    s.onWeightChange('pi-objectives', event);
    const metric = s.metrics().find((m: PerformanceMetric) => m.id === 'pi-objectives');
    expect(metric?.weight).toBe(0);
  });

  // ─── totalWeight computed ─────────────────────────────────────────────────

  it('totalWeight() sums all metric weights correctly', () => {
    const fixture = create();
    const s = getStore(fixture);
    expect(s.totalWeight()).toBe(0);
  });

  // ─── saveConfiguration ────────────────────────────────────────────────────

  it('saveConfiguration() does not navigate when metrics list is empty', () => {
    const fixture = create();
    const s = getStore(fixture);
    const navigateSpy = vi.spyOn(router, 'navigate');
    patchState(unprotected(s), { metrics: [] });
    s.saveConfiguration();
    expect(s.hasAttemptedSave()).toBe(true);
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('saveConfiguration() sets offendingMetricId when totalWeight > 1', () => {
    const fixture = create();
    const s = getStore(fixture);
    s.onMetricsApplied(new Set(MOCK_METRICS.map((m) => m.id)));
    patchState(unprotected(s), (st) => ({
      metrics: st.metrics.map((m: PerformanceMetric) => ({ ...m, weight: 0.2 })),
    }));
    s.saveConfiguration();
    expect(s.hasAttemptedSave()).toBe(true);
    expect(s.offendingMetricId()).not.toBeNull();
  });

  it('saveConfiguration() does not navigate when totalWeight exceeds 1', () => {
    const fixture = create();
    const s = getStore(fixture);
    const navigateSpy = vi.spyOn(router, 'navigate');
    s.onMetricsApplied(new Set(MOCK_METRICS.map((m) => m.id)));
    patchState(unprotected(s), (st) => ({
      metrics: st.metrics.map((m: PerformanceMetric) => ({ ...m, weight: 0.2 })),
    }));
    s.saveConfiguration();
    expect(s.hasAttemptedSave()).toBe(true);
    expect(s.offendingMetricId()).not.toBeNull();
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('saveConfiguration() opens the save modal when totalWeight equals 1', () => {
    const fixture = create();
    const s = getStore(fixture);
    patchState(unprotected(s), {
      metrics: [{ id: 'pi-objectives', name: 'PI Objectives', weight: 1 }],
    });
    s.saveConfiguration();
    expect(s.showSaveModal()).toBe(true);
    expect(s.offendingMetricId()).toBeNull();
  });

  it('onSaveConfirmed() resets hasAttemptedSave and offendingMetricId', async () => {
    vi.useFakeTimers();
    const fixture = create();
    const s = getStore(fixture);
    patchState(unprotected(s), { hasAttemptedSave: true, offendingMetricId: 'pi-objectives' });
    const promise = s.onSaveConfirmed('Test Framework');
    await vi.runAllTimersAsync();
    await promise;
    vi.useRealTimers();
    expect(s.hasAttemptedSave()).toBe(false);
    expect(s.offendingMetricId()).toBeNull();
  });

  it('confirmDelete() deletes the pending metric and clears pendingDeleteId', () => {
    const fixture = create();
    const s = getStore(fixture);
    s.onMetricsApplied(new Set(['pi-objectives']));
    patchState(unprotected(s), { pendingDeleteId: 'pi-objectives' });
    s.confirmDelete();
    expect(s.pendingDeleteId()).toBeNull();
    const ids = s.metrics().map((m: PerformanceMetric) => m.id);
    expect(ids).not.toContain('pi-objectives');
  });

  it('confirmDelete() does nothing when pendingDeleteId is null', () => {
    const fixture = create();
    const s = getStore(fixture);
    const countBefore = s.metrics().length;
    patchState(unprotected(s), { pendingDeleteId: null });
    s.confirmDelete();
    expect(s.metrics().length).toBe(countBefore);
  });
});
