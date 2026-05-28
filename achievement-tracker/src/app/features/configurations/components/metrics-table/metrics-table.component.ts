import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ButtonComponent } from '@shared/components/button/button.component';
import { PerformanceMetric } from '@configurations/configurations.interfaces';

@Component({
  selector: 'auts-metrics-table',
  imports: [ButtonComponent],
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
