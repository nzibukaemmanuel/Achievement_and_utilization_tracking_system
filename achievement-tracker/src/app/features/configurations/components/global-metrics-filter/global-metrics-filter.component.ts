import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  computed,
  input,
  output,
  signal,
} from '@angular/core';
import { ChevronDown, LucideAngularModule } from 'lucide-angular';

export type StatusOption = { readonly value: string; readonly label: string };

@Component({
  selector: 'auts-global-metrics-filter',
  imports: [LucideAngularModule],
  templateUrl: './global-metrics-filter.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GlobalMetricsFilterComponent {
  public readonly options = input.required<readonly StatusOption[]>();
  public readonly statusChange = output<string>();

  protected readonly ChevronDown = ChevronDown;

  protected readonly selectedValue = signal('');
  protected readonly dropdownOpen = signal(false);

  protected readonly selectedLabel = computed(
    () => this.options().find((o) => o.value === this.selectedValue())?.label ?? 'Filter by Status',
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
