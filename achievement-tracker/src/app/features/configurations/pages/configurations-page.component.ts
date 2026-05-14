import { ChangeDetectionStrategy, Component, HostListener, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Blocks, ChevronDown, LucideAngularModule, Plus, Search } from 'lucide-angular';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';

interface FilterOption {
  value: string;
  label: string;
}

@Component({
  selector: 'auts-configurations-page',
  imports: [LucideAngularModule, EmptyStateComponent, RouterLink],
  templateUrl: './configurations-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfigurationsPageComponent {
  protected readonly Blocks = Blocks;
  protected readonly ChevronDown = ChevronDown;
  protected readonly Plus = Plus;
  protected readonly Search = Search;

  protected readonly filterOptions: FilterOption[] = [
    { value: '', label: 'Filter by Status' },
    { value: 'active', label: 'Active' },
    { value: 'inactive', label: 'Inactive' },
  ];

  protected readonly dropdownOpen = signal(false);
  protected readonly selectedValue = signal('');
  protected readonly showDeleteModal = signal(false);

  protected readonly selectedLabel = computed(
    () =>
      this.filterOptions.find((o) => o.value === this.selectedValue())?.label ?? 'Filter by Status',
  );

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

  protected selectOption(value: string): void {
    this.selectedValue.set(value);
    this.dropdownOpen.set(false);
  }

  protected onDeleteConfirmed(): void {
    this.showDeleteModal.set(false);
  }

  protected onDeleteCancelled(): void {
    this.showDeleteModal.set(false);
  }
}
