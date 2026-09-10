import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { FilterOption } from '@core/types/filter-option.types';

export type { FilterOption };

let nextDropdownFilterId = 0;

@Component({
  selector: 'auts-dropdown-filter',
  imports: [IconComponent],
  templateUrl: './dropdown-filter.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DropdownFilterComponent {
  public readonly options = input.required<readonly FilterOption[]>();
  public readonly placeholder = input<string>('Filter');
  public readonly width = input<string>('w-full sm:w-40');
  public readonly triggerHeight = input<string>('h-11');
  public readonly pill = input<boolean>(false);
  public readonly hasError = input<boolean>(false);
  public readonly clearable = input<boolean>(false);
  /**
   * No longer has any effect: a native <select> lets each browser place its own
   * options popup, which page code cannot override. Kept so existing consumers
   * that still pass it don't break.
   */
  public readonly openUpward = input<boolean>(false);
  public readonly selectedValue = model<string>('');

  protected readonly selectId = `dropdown-filter-${nextDropdownFilterId++}`;

  protected readonly effectiveValue = computed(() => {
    const value = this.selectedValue();
    return this.options().some((option) => option.value === value) ? value : '';
  });

  /**
   * Many consumers already include their own empty-value entry (e.g. { value: '', label: 'All' })
   * to represent "no filter" as a real, selectable option — in that case a separate synthetic
   * placeholder option would collide with it, so only inject one when none exists.
   */
  protected readonly hasEmptyOption = computed(() =>
    this.options().some((option) => option.value === ''),
  );

  protected onSelectionChange(event: Event): void {
    this.selectedValue.set((event.target as HTMLSelectElement).value);
  }

  protected clearSelection(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.selectedValue.set('');
  }
}
