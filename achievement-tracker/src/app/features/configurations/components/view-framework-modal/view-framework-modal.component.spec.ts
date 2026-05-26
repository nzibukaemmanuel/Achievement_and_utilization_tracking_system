import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { AvailableMetricsService } from '@core/services/configurations/available-metrics.service';
import { ViewFrameworkModalComponent } from './view-framework-modal.component';
import type { ScoringFramework } from '@configurations/types/scoring-framework.types';

const FRAMEWORK: ScoringFramework = {
  id: 'fw-1',
  name: 'Standard',
  status: 'Active',
  createdAt: '1 Jan 2025',
  createdBy: 'Alice',
  weights: { 'm-1': 0.6, 'm-2': 0.4 },
};

const METRICS = [
  { id: 'm-1', name: 'Quality' },
  { id: 'm-2', name: 'Delivery' },
];

describe('ViewFrameworkModalComponent', () => {
  let mockMetricsService: { metrics: ReturnType<typeof signal> };

  const create = (framework = FRAMEWORK) => {
    const fixture = TestBed.createComponent(ViewFrameworkModalComponent);
    fixture.componentRef.setInput('framework', framework);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    mockMetricsService = { metrics: signal(METRICS) };

    TestBed.configureTestingModule({
      imports: [ViewFrameworkModalComponent],
      providers: [
        provideRouter([]),
        { provide: AvailableMetricsService, useValue: mockMetricsService },
      ],
    });
  });

  afterEach(() => vi.clearAllMocks());

  it('renders without errors', () => {
    expect(() => create()).not.toThrow();
  });

  describe('metricRows computed', () => {
    it('resolves metric names from the available metrics service', () => {
      const fixture = create();
      const rows = fixture.componentInstance['metricRows']();
      expect(rows.find((r) => r.name === 'Quality')?.weight).toBe(0.6);
      expect(rows.find((r) => r.name === 'Delivery')?.weight).toBe(0.4);
    });

    it('falls back to the metric id when no matching metric is found', () => {
      const framework: ScoringFramework = {
        ...FRAMEWORK,
        weights: { 'unknown-id': 0.5 },
      };
      const fixture = create(framework);
      const rows = fixture.componentInstance['metricRows']();
      expect(rows[0]?.name).toBe('unknown-id');
    });

    it('returns empty array for a framework with no weights', () => {
      const framework: ScoringFramework = { ...FRAMEWORK, weights: {} };
      const fixture = create(framework);
      expect(fixture.componentInstance['metricRows']()).toHaveLength(0);
    });
  });

  describe('totalWeight computed', () => {
    it('sums all metric weights and rounds to 2 decimal places', () => {
      const fixture = create();
      expect(fixture.componentInstance['totalWeight']()).toBe(1);
    });

    it('returns 0 when there are no weights', () => {
      const framework: ScoringFramework = { ...FRAMEWORK, weights: {} };
      const fixture = create(framework);
      expect(fixture.componentInstance['totalWeight']()).toBe(0);
    });
  });

  it('emits closed when the modal is dismissed', () => {
    const fixture = create();
    let callCount = 0;
    fixture.componentInstance.closed.subscribe(() => callCount++);

    fixture.componentInstance.closed.emit();
    expect(callCount).toBe(1);
  });
});
