import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { ManageColumnsComponent } from '../manage-columns/manage-columns.component';
import { ColumnDef, ScoringFramework } from '../../types/scoring-framework.types';
import { FRAMEWORK_COLUMNS } from '../../data/framework-columns.data';

@Component({
  selector: 'auts-frameworks-table',
  imports: [LucideAngularModule, ManageColumnsComponent],
  templateUrl: './frameworks-table.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FrameworksTableComponent {
  public readonly frameworks = input.required<ScoringFramework[]>();

  protected readonly columns = signal<ColumnDef[]>(FRAMEWORK_COLUMNS.map((col) => ({ ...col })));

  protected readonly visibleColumns = computed(() => this.columns().filter((col) => col.visible));

  protected weightDisplay(value: number | undefined): string {
    return value === undefined ? '—' : value.toFixed(2);
  }

  protected columnHeaderFirst(name: string): string {
    const parts = name.split(' ');
    return parts.slice(0, Math.ceil(parts.length / 2)).join(' ');
  }

  protected columnHeaderSecond(name: string): string {
    const parts = name.split(' ');
    return parts.slice(Math.ceil(parts.length / 2)).join(' ');
  }
}
