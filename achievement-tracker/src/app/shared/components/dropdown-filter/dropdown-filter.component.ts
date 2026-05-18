import { ChangeDetectionStrategy, Component, computed, input, model, signal } from '@angular/core';
import { IconComponent } from '@shared/components/icon/icon.component';
import { FilterOption } from '@shared/types/filter-option';

export type { FilterOption };

@Component({
  selector: 'auts-dropdown-filter',
  imports: [IconComponent],
  templateUrl: './dropdown-filter.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'onDocumentClick($event.target)',
  },
})
export class DropdownFilterComponent {
  public readonly options = input.required<FilterOption[]>();
  public readonly placeholder = input<string>('Filter');
  public readonly selectedValue = model<string>('');

  protected readonly dropdownOpen = signal(false);

  protected readonly selectedLabel = computed(() => {
    return (
      this.options().find((o) => o.value === this.selectedValue())?.label ?? this.placeholder()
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
