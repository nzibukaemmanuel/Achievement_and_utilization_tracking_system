import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  computed,
  inject,
  signal,
} from '@angular/core';
import { IconComponent } from '@shared/components/icon/icon.component';
import {
  BreadcrumbComponent,
  BreadcrumbItem,
} from '@shared/components/breadcrumb/breadcrumb.component';
import { ConfirmDeleteModalComponent } from '@shared/components/confirm-delete-modal/confirm-delete-modal.component';
import { MetricsTableComponent } from '@configurations/components/metrics-table/metrics-table.component';
import { PerformanceMetric } from '@configurations/configurations.interfaces';
import { ScoringFrameworksService } from '@configurations/services/scoring-frameworks.service';
import { AvailableMetricsService } from '@configurations/services/available-metrics.service';
import { DEFAULT_METRIC_WEIGHT, SEED_METRICS } from '@configurations/data/metrics.data';
import { ToastService } from '@core/services/toast.service';

@Component({
  selector: 'auts-configurations-editor',
  imports: [IconComponent, BreadcrumbComponent, ConfirmDeleteModalComponent, MetricsTableComponent],
  templateUrl: './configurations-editor.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfigurationsEditorComponent {
  public readonly breadcrumbs: BreadcrumbItem[] = [
    { label: 'Scoring Framework', routerLink: '/configurations' },
    { label: 'Create Framework' },
  ];

  public readonly metrics = signal<readonly Readonly<PerformanceMetric>[]>(SEED_METRICS);
  public readonly isDropdownOpen = signal(false);
  public readonly selectedMetricIds = signal<Set<string>>(new Set());
  public readonly hasAttemptedSave = signal(false);
  public readonly offendingMetricId = signal<string | null>(null);
  public readonly pendingDeleteId = signal<string | null>(null);

  // Round to 2 dp — `0.08 * 6` produces 0.48000000000000004 in IEEE 754.
  public readonly totalWeight = computed(() => {
    const sum = this.metrics().reduce((acc, metric) => acc + metric.weight, 0);
    return Math.round(sum * 100) / 100;
  });

  public readonly availableToAdd = inject(AvailableMetricsService).metrics;

  public readonly selectedDropdownMetrics = computed(() =>
    this.availableToAdd().filter((metric) => this.selectedMetricIds().has(metric.id)),
  );

  public readonly isAllSelected = computed(() => {
    const available = this.availableToAdd();
    return available.length > 0 && available.every((m) => this.selectedMetricIds().has(m.id));
  });

  private readonly frameworksService = inject(ScoringFrameworksService);
  private readonly toast = inject(ToastService);

  @HostListener('document:click', ['$event'])
  public onDocumentClick(event: Event): void {
    if (!(event.target as HTMLElement).closest('.dropdown-anchor')) {
      this.isDropdownOpen.set(false);
    }
  }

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
    for (const available of this.availableToAdd()) {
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

  public confirmDelete(): void {
    const id = this.pendingDeleteId();
    if (id) {
      this.deleteMetric(id);
      this.toast.success('Metric deleted successfully');
    }
    this.pendingDeleteId.set(null);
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
      this.toast.error('Failed to add metrics');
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
      this.toast.error('Failed to add metrics');
      return;
    }

    const weights: Record<string, number> = {};
    for (const metric of this.metrics()) {
      weights[metric.id] = metric.weight;
    }

    this.frameworksService.add(weights);

    this.hasAttemptedSave.set(false);
    this.offendingMetricId.set(null);
    this.toast.success('Metrics saved successfully');
  }
}
