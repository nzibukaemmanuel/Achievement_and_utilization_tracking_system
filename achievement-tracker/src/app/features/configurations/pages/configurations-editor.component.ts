import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Download, LucideAngularModule, Plus, Trash2 } from 'lucide-angular';
import {
  BreadcrumbComponent,
  BreadcrumbItem,
} from '@shared/components/breadcrumb/breadcrumb.component';
import { PerformanceMetric } from '../configurations.interfaces';
import { ScoringFrameworksService } from '../services/scoring-frameworks.service';
import { AVAILABLE_METRICS, DEFAULT_METRIC_WEIGHT, SEED_METRICS } from '../data/metrics.data';

@Component({
  selector: 'auts-configurations-editor',
  imports: [LucideAngularModule, BreadcrumbComponent],
  templateUrl: './configurations-editor.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfigurationsEditorComponent {
  protected readonly Plus = Plus;
  protected readonly Download = Download;
  protected readonly Trash2 = Trash2;

  protected readonly breadcrumbs: BreadcrumbItem[] = [
    { label: 'Configurations', routerLink: '/configurations' },
    { label: 'Metrics' },
  ];

  protected readonly metrics = signal<readonly Readonly<PerformanceMetric>[]>(SEED_METRICS);
  protected readonly isDropdownOpen = signal(false);
  protected readonly selectedMetricIds = signal<Set<string>>(new Set());
  protected readonly hasAttemptedSave = signal(false);
  protected readonly offendingMetricId = signal<string | null>(null);

  // Round to 2 dp — `0.08 * 6` produces 0.48000000000000004 in IEEE 754.
  protected readonly totalWeight = computed(() => {
    const sum = this.metrics().reduce((acc, metric) => acc + metric.weight, 0);
    return Math.round(sum * 100) / 100;
  });

  protected readonly availableToAdd = computed(() => AVAILABLE_METRICS);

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

  private readonly router = inject(Router);
  private readonly frameworksService = inject(ScoringFrameworksService);

  protected toggleDropdown(): void {
    if (!this.isDropdownOpen()) {
      // Pre-select metrics that are already in the table.
      const existingIds = new Set(this.metrics().map((metric) => metric.id));
      this.selectedMetricIds.set(existingIds);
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

  protected deleteMetric(id: string): void {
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
    this.hasAttemptedSave.set(true);
    if (this.metrics().length === 0) return;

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

    const weights: Record<string, number> = {};
    for (const metric of this.metrics()) {
      weights[metric.id] = metric.weight;
    }

    this.frameworksService.add(weights);

    this.hasAttemptedSave.set(false);
    this.offendingMetricId.set(null);
    this.router.navigate(['/configurations']);
  }
}
