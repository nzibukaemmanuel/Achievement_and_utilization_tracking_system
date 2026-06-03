import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { NumericOnlyDirective } from '@core/directives/numeric-only.directive';
import { PerformanceMetric } from '@core/types/configuration.types';

@Component({
  selector: 'auts-metrics-table',
  imports: [ButtonComponent, NumericOnlyDirective],
  templateUrl: './metrics-table.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MetricsTableComponent {
  public readonly metrics = input.required<readonly Readonly<PerformanceMetric>[]>();
  public readonly offendingMetricId = input<string | null>(null);
  public readonly totalWeight = input<number>(0);

  public readonly weightChange = output<{ id: string; event: Event }>();
  public readonly deleteRequest = output<string>();

  public onWeightChange(id: string, event: Event): void {
    this.weightChange.emit({ id, event });
  }
}
