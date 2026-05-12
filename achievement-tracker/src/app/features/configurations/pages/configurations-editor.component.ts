import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { Download, LucideAngularModule, Plus, Trash2, X } from 'lucide-angular';

type PerformanceMetric = { readonly id: string; readonly name: string; readonly weight: number };
type AvailableMetric = { readonly id: string; readonly name: string };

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
  protected readonly Plus = Plus;
  protected readonly Download = Download;
  protected readonly Trash2 = Trash2;
  protected readonly X = X;

  protected readonly metrics = signal<readonly PerformanceMetric[]>(SEED_METRICS);
  protected readonly isDropdownOpen = signal(false);
  protected readonly selectedMetricIds = signal<Set<string>>(new Set());

  // Round to 2 dp — `0.08 * 6` produces 0.48000000000000004 in IEEE 754.
  protected readonly totalWeight = computed(() => {
    const sum = this.metrics().reduce((acc, metric) => acc + metric.weight, 0);
    return Math.round(sum * 100) / 100;
  });

  // Catalogue minus what's already in the table — you can't re-add a metric.
  protected readonly availableToAdd = computed(() => {
    const existing = new Set(this.metrics().map((metric) => metric.id));
    return AVAILABLE_METRICS.filter((metric) => !existing.has(metric.id));
  });

  protected readonly selectedDropdownMetrics = computed(() =>
    this.availableToAdd().filter((metric) => this.selectedMetricIds().has(metric.id)),
  );

  protected readonly unselectedDropdownMetrics = computed(() =>
    this.availableToAdd().filter((metric) => !this.selectedMetricIds().has(metric.id)),
  );

  protected readonly isAllSelected = computed(() => {
    const available = this.availableToAdd();
    return available.length > 0 && available.every((m) => this.selectedMetricIds().has(m.id));
  });

  protected toggleDropdown(): void {
    if (!this.isDropdownOpen()) {
      this.selectedMetricIds.set(new Set());
    }
    this.isDropdownOpen.update((open) => !open);
  }

  protected toggleSelectAll(): void {
    if (this.isAllSelected()) {
      this.selectedMetricIds.set(new Set());
    } else {
      this.selectedMetricIds.set(new Set(this.availableToAdd().map((metric) => metric.id)));
    }
  }

  protected toggleMetricSelection(id: string): void {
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

  protected clearSelection(): void {
    this.selectedMetricIds.set(new Set());
  }

  protected applySelection(): void {
    const selected = this.selectedMetricIds();
    const additions: PerformanceMetric[] = [];
    for (const available of this.availableToAdd()) {
      if (!selected.has(available.id)) continue;
      additions.push({
        id: available.id,
        name: available.name,
        weight: DEFAULT_METRIC_WEIGHT,
      });
    }
    if (additions.length > 0) {
      this.metrics.update((current) => [...current, ...additions]);
    }
    this.selectedMetricIds.set(new Set());
    this.isDropdownOpen.set(false);
  }

  protected removeMetric(id: string): void {
    this.metrics.update((current) => current.filter((metric) => metric.id !== id));
  }

  protected onWeightChange(id: string, event: Event): void {
    const target = event.target as HTMLInputElement;
    const parsed = Number(target.value);
    const weight = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    this.metrics.update((current) =>
      current.map((metric) => (metric.id === id ? { ...metric, weight } : metric)),
    );
  }

  protected saveConfiguration(): void {
    // Persistence lands when the backend endpoint is available.
  }
}
