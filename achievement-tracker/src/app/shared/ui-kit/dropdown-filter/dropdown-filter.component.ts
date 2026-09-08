import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { FilterOption } from '@core/types/filter-option.types';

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
  public readonly options = input.required<readonly FilterOption[]>();
  public readonly placeholder = input<string>('Filter');
  public readonly width = input<string>('w-full sm:w-40');
  public readonly triggerHeight = input<string>('h-11');
  public readonly pill = input<boolean>(false);
  public readonly hasError = input<boolean>(false);
  public readonly clearable = input<boolean>(false);
  public readonly openUpward = input<boolean>(false);
  public readonly selectedValue = model<string>('');

  protected readonly dropdownOpen = signal(false);

  protected readonly selectedLabel = computed(() => {
    if (!this.selectedValue()) return this.placeholder();
    return (
      this.options().find((o) => o.value === this.selectedValue())?.label ?? this.placeholder()
    );
  });

  protected readonly isScrollable = computed(() => this.options().length > 6);

  private readonly elementRef = inject(ElementRef);

  protected onDocumentClick(target: EventTarget | null): void {
    if (target instanceof Node && !this.elementRef.nativeElement.contains(target)) {
      this.dropdownOpen.set(false);
    }
  }

  protected toggleDropdown(): void {
    this.dropdownOpen.update((open) => !open);
  }

  protected onTriggerKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    this.toggleDropdown();
  }

  protected closeDropdown(): void {
    this.dropdownOpen.set(false);
  }

  protected selectOption(optionValue: string): void {
    this.selectedValue.set(optionValue);
    this.dropdownOpen.set(false);
  }

  protected clearSelection(event: Event): void {
    event.stopPropagation();
    this.selectedValue.set('');
    this.dropdownOpen.set(false);
  }
}
