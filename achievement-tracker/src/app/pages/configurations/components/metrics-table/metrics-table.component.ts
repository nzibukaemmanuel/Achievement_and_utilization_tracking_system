import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  TemplateRef,
  computed,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { NumericOnlyDirective } from '@core/directives/numeric-only.directive';
import { TableComponent, TableColumn } from '@shared/ui-kit/table/table.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { PerformanceMetric } from '@core/types/configuration.types';
import { focusNextMatch } from '@helpers/keyboard-nav.utils';

@Component({
  selector: 'auts-metrics-table',
  imports: [ButtonComponent, NumericOnlyDirective, TableComponent, EmptyStateComponent],
  templateUrl: './metrics-table.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MetricsTableComponent {
  public readonly metrics = input.required<readonly Readonly<PerformanceMetric>[]>();
  public readonly weightExceedsLimit = input<boolean>(false);
  public readonly title = input<string>('');
  public readonly canRemove = input<(m: PerformanceMetric) => boolean>(() => true);

  public readonly weightChange = output<{ id: string; event: Event }>();
  public readonly deleteRequest = output<string>();

  private readonly _weightCellTpl =
    viewChild.required<TemplateRef<{ $implicit: PerformanceMetric }>>('weightCell');
  private readonly _actionCellTpl =
    viewChild.required<TemplateRef<{ $implicit: PerformanceMetric }>>('actionCell');

  protected readonly columns = computed((): TableColumn<PerformanceMetric>[] => [
    {
      kind: 'text',
      header: 'Performance Metrics',
      cell: (m) => m.name,
      colWidth: 'w-6/12',
    },
    {
      kind: 'template',
      header: 'Weight',
      templateRef: this._weightCellTpl(),
      colWidth: 'w-4/12',
    },
    {
      kind: 'template',
      header: 'Actions',
      templateRef: this._actionCellTpl(),
      colWidth: 'w-2/12',
    },
  ]);

  private readonly _elementRef = inject(ElementRef<HTMLElement>);

  public onWeightChange(id: string, event: Event): void {
    this.weightChange.emit({ id, event });
  }

  protected onWeightEnter(event: Event): void {
    event.preventDefault();
    focusNextMatch(
      this._elementRef.nativeElement,
      event.target as HTMLElement,
      'input[id^="weight-"]',
    );
  }
}
