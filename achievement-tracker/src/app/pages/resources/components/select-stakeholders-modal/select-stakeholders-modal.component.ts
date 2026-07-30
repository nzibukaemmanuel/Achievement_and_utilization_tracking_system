import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  input,
  output,
  signal,
} from '@angular/core';
import { ModalComponent } from '@shared/ui-kit/modal/modal.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { Stakeholder } from '@core/types/project.types';

@Component({
  selector: 'auts-select-stakeholders-modal',
  imports: [ModalComponent, IconComponent],
  templateUrl: './select-stakeholders-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectStakeholdersModalComponent implements OnInit {
  public readonly items = input.required<readonly Stakeholder[]>();
  public readonly selected = input<Set<string>>(new Set());

  public readonly applied = output<Set<string>>();
  public readonly cancelled = output<void>();

  protected readonly draft = signal<Set<string>>(new Set());
  protected readonly dropdownOpen = signal(false);
  protected readonly searchQuery = signal('');

  protected readonly selectedCount = computed(() => this.draft().size);

  protected readonly filteredItems = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    if (!query) return this.items();
    return this.items().filter((item) => item.name.toLowerCase().includes(query));
  });

  public ngOnInit(): void {
    this.draft.set(new Set(this.selected()));
  }

  protected toggleDropdown(): void {
    if (!this.dropdownOpen()) {
      this.searchQuery.set('');
    }
    this.dropdownOpen.update((open) => !open);
  }

  protected setSearchQuery(query: string): void {
    this.searchQuery.set(query);
  }

  protected toggleItem(id: string): void {
    this.draft.update((set) => {
      const next = new Set(set);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  protected onConfirm(): void {
    this.applied.emit(new Set(this.draft()));
  }

  protected onCancel(): void {
    this.cancelled.emit();
  }
}
