import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { ButtonComponent } from '@shared/components/button/button.component';
import { ScoringFramework } from '@configurations/types/scoring-framework.types';
import { AvailableMetricsService } from '@core/services/configurations/available-metrics.service';
import { roundWeight } from '@shared/utils/math.utils';

@Component({
  selector: 'auts-view-framework-modal',
  imports: [ButtonComponent],
  templateUrl: './view-framework-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ViewFrameworkModalComponent {
  public readonly framework = input.required<ScoringFramework>();
  public readonly closed = output<void>();

  protected readonly metricRows = computed(() => {
    const metrics = this.availableMetrics();
    const weights = this.framework().weights;
    return Object.entries(weights).map(([id, weight]) => ({
      name: metrics.find((m) => m.id === id)?.name ?? id,
      weight,
    }));
  });

  protected readonly totalWeight = computed(() => {
    const sum = this.metricRows().reduce((acc, r) => acc + r.weight, 0);
    return roundWeight(sum);
  });

  private readonly availableMetrics = inject(AvailableMetricsService).metrics;
}
