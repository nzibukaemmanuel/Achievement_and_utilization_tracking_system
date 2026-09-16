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

let nextDropdownFilterId = 0;

const TYPEAHEAD_RESET_MS = 500;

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
  protected readonly highlightedIndex = signal(-1);

  protected readonly selectedLabel = computed(() => {
    if (!this.selectedValue()) return this.placeholder();
    return (
      this.options().find((o) => o.value === this.selectedValue())?.label ?? this.placeholder()
    );
  });

  protected readonly isScrollable = computed(() => this.options().length > 6);

  protected readonly menuId = `dropdown-filter-menu-${nextDropdownFilterId++}`;

  protected readonly activeDescendantId = computed(() => {
    if (!this.dropdownOpen() || this.highlightedIndex() < 0) return null;
    return this.optionId(this.highlightedIndex());
  });

  private readonly _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private _typeaheadBuffer = '';
  private _typeaheadTimeoutId?: ReturnType<typeof setTimeout>;

  protected optionId(index: number): string {
    return `${this.menuId}-option-${index}`;
  }

  protected onDocumentClick(target: EventTarget | null): void {
    if (target instanceof Node && !this._elementRef.nativeElement.contains(target)) {
      this.closeDropdown();
    }
  }

  protected toggleDropdown(): void {
    if (this.dropdownOpen()) {
      this.closeDropdown();
    } else {
      this.openDropdown();
    }
  }

  private openDropdown(): void {
    const selectedIndex = this.options().findIndex((o) => o.value === this.selectedValue());
    let highlightIndex = -1;
    if (selectedIndex >= 0) {
      highlightIndex = selectedIndex;
    } else if (this.options().length) {
      highlightIndex = 0;
    }
    this.highlightedIndex.set(highlightIndex);
    this.dropdownOpen.set(true);
  }

  protected closeDropdown(): void {
    this.dropdownOpen.set(false);
    this.highlightedIndex.set(-1);
  }

  protected onTriggerKeydown(event: KeyboardEvent): void {
    if (!this.dropdownOpen()) {
      switch (event.key) {
        case 'ArrowDown':
        case 'ArrowUp':
        case 'Enter':
        case ' ':
          event.preventDefault();
          this.openDropdown();
          return;
        default:
          if (event.key.length === 1) {
            event.preventDefault();
            this.typeahead(event.key);
          }
          return;
      }
    }

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        this.moveHighlight(1);
        break;
      case 'ArrowUp':
        event.preventDefault();
        this.moveHighlight(-1);
        break;
      case 'Home':
        event.preventDefault();
        this.highlightedIndex.set(this.options().length ? 0 : -1);
        break;
      case 'End':
        event.preventDefault();
        this.highlightedIndex.set(this.options().length - 1);
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        this.commitHighlighted();
        break;
      case 'Escape':
        event.preventDefault();
        this.closeDropdown();
        break;
      case 'Tab':
        this.closeDropdown();
        break;
      default:
        if (event.key.length === 1) {
          event.preventDefault();
          this.typeahead(event.key);
        }
        break;
    }
  }

  private moveHighlight(delta: 1 | -1): void {
    const count = this.options().length;
    if (!count) return;
    const current = this.highlightedIndex();
    this.highlightedIndex.set((current + delta + count) % count);
  }

  private commitHighlighted(): void {
    const option = this.options()[this.highlightedIndex()];
    if (option) this.selectOption(option.value);
  }

  private typeahead(char: string): void {
    if (this._typeaheadTimeoutId) clearTimeout(this._typeaheadTimeoutId);
    this._typeaheadBuffer += char.toLowerCase();
    this._typeaheadTimeoutId = setTimeout(() => {
      this._typeaheadBuffer = '';
    }, TYPEAHEAD_RESET_MS);

    const options = this.options();
    const startIndex = this.dropdownOpen() ? this.highlightedIndex() + 1 : 0;
    const match = this.findTypeaheadMatch(options, startIndex);
    if (!match) return;

    if (this.dropdownOpen()) {
      this.highlightedIndex.set(match.index);
    } else {
      this.selectOption(match.option.value);
    }
  }

  private findTypeaheadMatch(
    options: readonly FilterOption[],
    startIndex: number,
  ): { option: FilterOption; index: number } | undefined {
    for (let offset = 0; offset < options.length; offset++) {
      const index = (startIndex + offset) % options.length;
      if (options[index].label.toLowerCase().startsWith(this._typeaheadBuffer)) {
        return { option: options[index], index };
      }
    }
    return undefined;
  }

  protected selectOption(optionValue: string): void {
    this.selectedValue.set(optionValue);
    this.closeDropdown();
  }

  protected clearSelection(event: Event): void {
    event.stopPropagation();
    this.selectedValue.set('');
    this.closeDropdown();
  }
}
