import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Download, LucideAngularModule, Plus, Trash2 } from 'lucide-angular';

export type PerformanceMetric = {
  readonly id: string;
  readonly name: string;
  readonly weight: number;
};
export type AvailableMetric = { readonly id: string; readonly name: string };

const DEFAULT_METRIC_WEIGHT = 0.08;

const SEED_METRICS: readonly PerformanceMetric[] = [
  { id: 'pi-objectives', name: 'PI Objectives', weight: DEFAULT_METRIC_WEIGHT },
  { id: 'operational-stability', name: 'Operational Stability', weight: DEFAULT_METRIC_WEIGHT },
  {
    id: 'stakeholder-satisfaction',
    name: 'Stakeholder Satisfaction',
    weight: DEFAULT_METRIC_WEIGHT,
  },
  { id: 'sonarqube-reports', name: 'SonarQube Reports', weight: DEFAULT_METRIC_WEIGHT },
  { id: 'security-rating', name: 'Security Rating', weight: DEFAULT_METRIC_WEIGHT },
  { id: 'ai-usage', name: 'AI Usage', weight: DEFAULT_METRIC_WEIGHT },
];

const AVAILABLE_METRICS: readonly AvailableMetric[] = [
  { id: 'pi-objectives', name: 'PI Objectives' },
  { id: 'operational-stability', name: 'Operational Stability' },
  { id: 'stakeholder-satisfaction', name: 'Stakeholder Satisfaction' },
  { id: 'sonarqube-reports', name: 'SonarQube Reports' },
  { id: 'security-rating', name: 'Security Rating' },
  { id: 'ai-usage', name: 'AI Usage' },
  { id: 'code-quality', name: 'Code Quality' },
  { id: 'team-performance', name: 'Team Performance' },
  { id: 'customer-satisfaction', name: 'Customer Satisfaction' },
];

@Component({
  selector: 'auts-configurations-editor',
  imports: [LucideAngularModule],
  templateUrl: './configurations-editor.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfigurationsEditorComponent {
  public readonly Plus = Plus;
  public readonly Download = Download;
  public readonly Trash2 = Trash2;

  public readonly metrics = signal<readonly PerformanceMetric[]>(SEED_METRICS);
  public readonly isDropdownOpen = signal(false);
  public readonly selectedMetricIds = signal<Set<string>>(new Set());
  public readonly hasAttemptedSave = signal(false);
  public readonly offendingMetricId = signal<string | null>(null);

  // Round to 2 dp — `0.08 * 6` produces 0.48000000000000004 in IEEE 754.
  public readonly totalWeight = computed(() => {
    const sum = this.metrics().reduce((acc, metric) => acc + metric.weight, 0);
    return Math.round(sum * 100) / 100;
  });

  // All metrics from the catalogue, available to select in the dropdown.
  public readonly availableToAdd = computed(() => AVAILABLE_METRICS);

  public readonly selectedDropdownMetrics = computed(() =>
    this.availableToAdd().filter((metric) => this.selectedMetricIds().has(metric.id)),
  );

  public readonly unselectedDropdownMetrics = computed(() =>
    this.availableToAdd().filter((metric) => !this.selectedMetricIds().has(metric.id)),
  );

  public readonly isAllSelected = computed(() => {
    const available = this.availableToAdd();
    return available.length > 0 && available.every((m) => this.selectedMetricIds().has(m.id));
  });

  private readonly router = inject(Router);

  public toggleDropdown(): void {
    if (!this.isDropdownOpen()) {
      // Pre-select metrics that are already in the table.
      const existingIds = new Set(this.metrics().map((metric) => metric.id));
      this.selectedMetricIds.set(existingIds);
    }
    this.isDropdownOpen.update((open) => !open);
  }

  public toggleSelectAll(): void {
    if (this.isAllSelected()) {
      this.selectedMetricIds.set(new Set());
    } else {
      this.selectedMetricIds.set(new Set(this.availableToAdd().map((metric) => metric.id)));
    }
  }

  public toggleMetricSelection(id: string): void {
    this.selectedMetricIds.update((selected) => {
      const next = new Set(selected);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  public clearSelection(): void {
    this.selectedMetricIds.set(new Set());
  }

  public applySelection(): void {
    const selected = this.selectedMetricIds();
    const existingById = new Map(this.metrics().map((m) => [m.id, m]));

    const next: PerformanceMetric[] = [];
    for (const available of AVAILABLE_METRICS) {
      if (!selected.has(available.id)) continue;
      // Preserve existing weight if already in the table, otherwise use default.
      next.push(existingById.get(available.id) ?? { ...available, weight: DEFAULT_METRIC_WEIGHT });
    }

    this.metrics.set(next);
    this.selectedMetricIds.set(new Set());
    this.isDropdownOpen.set(false);
  }

  public deleteMetric(id: string): void {
    this.metrics.update((current) => current.filter((metric) => metric.id !== id));
  }

  public onWeightChange(id: string, event: Event): void {
    const target = event.target as HTMLInputElement;
    const parsed = Number(target.value);
    const weight = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    this.metrics.update((current) =>
      current.map((metric) => (metric.id === id ? { ...metric, weight } : metric)),
    );
  }

  public saveConfiguration(): void {
    this.hasAttemptedSave.set(true);
    if (this.metrics().length === 0) {
      return;
    }
    if (this.totalWeight() > 1) {
      let running = 0;
      let culprit: string | null = null;
      for (const metric of this.metrics()) {
        running = Math.round((running + metric.weight) * 100) / 100;
        if (running > 1) {
          culprit = metric.id;
          break;
        }
      }
      this.offendingMetricId.set(culprit);
      return;
    }
    this.hasAttemptedSave.set(false);
    this.offendingMetricId.set(null);
    this.router.navigate(['/configurations']);
  }
}
