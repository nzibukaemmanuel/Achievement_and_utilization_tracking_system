import { ChangeDetectionStrategy, Component, OnInit, input, output, signal } from '@angular/core';
import { ButtonComponent } from '@shared/components/button/button.component';

@Component({
  selector: 'auts-manage-columns-panel',
  imports: [ButtonComponent],
  templateUrl: './manage-columns-panel.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ManageColumnsPanelComponent implements OnInit {
  public readonly columns = input.required<string[]>();
  public readonly selected = input.required<string[]>();
  public readonly applied = output<string[]>();
  public readonly closed = output<void>();

  protected readonly draft = signal<string[]>([]);

  public ngOnInit(): void {
    const sel = this.selected();
    this.draft.set(sel.length > 0 ? [...sel] : [...this.columns()]);
  }

  protected isAllSelected(): boolean {
    return this.draft().length === this.columns().length;
  }

  protected isChecked(col: string): boolean {
    return this.draft().includes(col);
  }

  protected toggleAll(): void {
    this.draft.set(this.isAllSelected() ? [] : [...this.columns()]);
  }

  protected toggle(col: string): void {
    this.draft.update((d) => (d.includes(col) ? d.filter((c) => c !== col) : [...d, col]));
  }

  protected clearAll(): void {
    this.draft.set([]);
  }

  protected apply(): void {
    this.applied.emit([...this.draft()]);
  }
}
