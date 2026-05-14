import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { EllipsisVertical, LucideAngularModule } from 'lucide-angular';
import { GlobalMetric } from '../../types/global-metric.types';

@Component({
  selector: 'auts-global-metrics-table',
  imports: [LucideAngularModule, FormsModule],
  templateUrl: './global-metrics-table.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GlobalMetricsTableComponent {
  public readonly metrics = input.required<readonly GlobalMetric[]>();
  public readonly openMenuId = input<string | null>(null);
  public readonly newMetricId = input<string | null>(null);

  public readonly menuToggle = output<string>();
  public readonly menuClose = output<void>();
  public readonly activate = output<string>();
  public readonly deactivate = output<string>();
  public readonly delete = output<string>();
  public readonly metricNameChange = output<{ id: string; name: string }>();
  public readonly commitNewMetric = output<void>();

  protected readonly EllipsisVertical = EllipsisVertical;
}
