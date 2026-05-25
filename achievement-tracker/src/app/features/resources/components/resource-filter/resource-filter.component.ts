import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  computed,
  input,
  output,
  signal,
} from '@angular/core';
import { IconComponent } from '@shared/components/icon/icon.component';
import { FilterOption } from '@shared/types/filter-option';

@Component({
  selector: 'auts-resource-filter',
  imports: [IconComponent],
  templateUrl: './resource-filter.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResourceFilterComponent {
  public readonly options = input.required<FilterOption[]>();
  public readonly placeholder = input<string>('Filter');

  public readonly filterChange = output<string>();

  protected readonly selectedValue = signal('');
  protected readonly dropdownOpen = signal(false);

  protected readonly selectedLabel = computed(
    () => this.options().find((o) => o.value === this.selectedValue())?.label ?? this.placeholder(),
  );

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: Event): void {
    if (!(event.target as HTMLElement).closest('[data-dropdown="resource-filter"]')) {
      this.dropdownOpen.set(false);
    }
  }

  protected toggleDropdown(): void {
    this.dropdownOpen.update((open) => !open);
  }

  protected selectOption(optionValue: string): void {
    this.selectedValue.set(optionValue);
    this.dropdownOpen.set(false);
    this.filterChange.emit(optionValue);
  }
}
