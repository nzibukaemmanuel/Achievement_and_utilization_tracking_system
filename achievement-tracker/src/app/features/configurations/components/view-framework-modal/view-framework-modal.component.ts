import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
  OnInit,
} from '@angular/core';
import { ButtonComponent } from '@shared/components/button/button.component';
import { ScoringFrameworksService } from '@core/services/configurations/scoring-frameworks.service';
import { roundWeight } from '@shared/utils/math.utils';

@Component({
  selector: 'auts-view-framework-modal',
  imports: [ButtonComponent],
  templateUrl: './view-framework-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ViewFrameworkModalComponent implements OnInit {
  public readonly frameworkId = input.required<string>();
  public readonly closed = output<void>();

  protected readonly loading = signal(true);
  protected readonly frameworkName = signal('');
  protected readonly usage = signal('');
  protected readonly metricRows = signal<{ name: string; weight: number }[]>([]);

  protected readonly totalWeight = computed(() => {
    const sum = this.metricRows().reduce((acc, r) => acc + r.weight, 0);
    return roundWeight(sum);
  });

  private readonly service = inject(ScoringFrameworksService);

  public ngOnInit(): void {
    this.service
      .getById(this.frameworkId())
      .then((framework) => {
        this.frameworkName.set(framework.name);
        this.usage.set(framework.piCodes.join(', ') || 'None');
        this.metricRows.set(framework.metrics);
      })
      .finally(() => this.loading.set(false));
  }
}
