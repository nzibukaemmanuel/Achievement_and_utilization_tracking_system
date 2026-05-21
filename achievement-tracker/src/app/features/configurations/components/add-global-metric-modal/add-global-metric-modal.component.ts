import { ChangeDetectionStrategy, Component, output, signal } from '@angular/core';

@Component({
  selector: 'auts-add-global-metric-modal',
  imports: [],
  templateUrl: './add-global-metric-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddGlobalMetricModalComponent {
  public readonly confirmed = output<string>();
  public readonly cancelled = output<void>();

  protected readonly metricName = signal('');

  protected onAdd(): void {
    const name = this.metricName().trim();
    if (!name) return;
    this.confirmed.emit(name);
    this.metricName.set('');
  }

  protected onCancel(): void {
    this.metricName.set('');
    this.cancelled.emit();
  }
}
