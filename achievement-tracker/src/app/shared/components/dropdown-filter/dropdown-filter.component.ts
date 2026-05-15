import { ChangeDetectionStrategy, Component, computed, input, model, signal } from '@angular/core';
import { ChevronDown, LucideAngularModule } from 'lucide-angular';
import { FilterOption } from '@shared/types/filter-option';

export type { FilterOption };

@Component({
  selector: 'auts-dropdown-filter',
  imports: [LucideAngularModule],
  templateUrl: './dropdown-filter.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'onDocumentClick($event.target)',
  },
})
export class DropdownFilterComponent {
  public readonly options = input.required<FilterOption[]>();
  public readonly selectedValue = model<string>('');

  protected readonly ChevronDown = ChevronDown;
  protected readonly dropdownOpen = signal(false);

  protected readonly selectedLabel = computed(() => {
    return (
      this.options().find((o) => o.value === this.selectedValue())?.label ??
      this.options()[0]?.label
    );
  });

  protected onDocumentClick(target: EventTarget | null): void {
    const container = document.querySelector('[data-dropdown="filter"]');
    if (container && target instanceof Node && !container.contains(target)) {
      this.dropdownOpen.set(false);
    }
  }

  protected toggleDropdown(): void {
    this.dropdownOpen.update((open) => !open);
  }

  protected selectOption(optionValue: string): void {
    this.selectedValue.set(optionValue);
    this.dropdownOpen.set(false);
  }
}
