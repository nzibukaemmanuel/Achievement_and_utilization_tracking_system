import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  computed,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';

export type StatusOption = { readonly value: string; readonly label: string };

@Component({
  selector: 'auts-global-metrics-filter',
  imports: [IconComponent],
  templateUrl: './global-metrics-filter.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GlobalMetricsFilterComponent {
  public readonly options = input.required<readonly StatusOption[]>();
  /** The value to show as selected, e.g. one restored from the URL. */
  public readonly selected = input<string | null>(null);
  public readonly statusChange = output<string>();

  protected readonly selectedValue = linkedSignal<string | null>(() => this.selected());
  protected readonly dropdownOpen = signal(false);

  public readonly placeholder = input<string>('Filter');

  protected readonly selectedLabel = computed(
    () => this.options().find((o) => o.value === this.selectedValue())?.label ?? this.placeholder(),
  );

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: Event): void {
    if (!(event.target as HTMLElement).closest('[data-dropdown]')) {
      this.dropdownOpen.set(false);
    }
  }

  protected toggle(): void {
    this.dropdownOpen.update((open) => !open);
  }

  protected select(value: string): void {
    this.selectedValue.set(value);
    this.dropdownOpen.set(false);
    this.statusChange.emit(value);
  }
}
