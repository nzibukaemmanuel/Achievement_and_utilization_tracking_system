import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  computed,
  input,
  model,
  signal,
} from '@angular/core';
import { ChevronDown, LucideAngularModule } from 'lucide-angular';

export interface FilterOption {
  value: string;
  label: string;
}

@Component({
  selector: 'auts-dropdown-filter',
  imports: [LucideAngularModule],
  templateUrl: './dropdown-filter.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DropdownFilterComponent {
  public readonly options = input.required<FilterOption[]>();
  public readonly value = model<string>('');

  protected readonly ChevronDown = ChevronDown;
  protected readonly dropdownOpen = signal(false);

  protected readonly selectedLabel = computed(() => {
    return this.options().find((o) => o.value === this.value())?.label ?? this.options()[0]?.label;
  });

  @HostListener('document:click', ['$event.target'])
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
    this.value.set(optionValue);
    this.dropdownOpen.set(false);
  }
}
