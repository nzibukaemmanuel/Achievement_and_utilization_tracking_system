import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { IconComponent } from '@shared/components/icon/icon.component';
import { ModalComponent } from '@shared/components/modal/modal.component';
import type { CheckboxDropdownItem } from '@shared/components/checkbox-dropdown/checkbox-dropdown.component';

@Component({
  selector: 'auts-add-project-to-pi-modal',
  imports: [IconComponent, ModalComponent],
  templateUrl: './add-project-to-pi-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddProjectToPiModalComponent {
  public readonly projects = input<readonly CheckboxDropdownItem[]>([]);

  public readonly confirmed = output<Set<string>>();
  public readonly cancelled = output<void>();

  protected readonly selectedIds = signal<Set<string>>(new Set());
  protected readonly isDropdownOpen = signal(false);

  protected readonly triggerLabel = computed(() => {
    const count = this.selectedIds().size;
    if (count === 0) return 'Select projects';
    return `${count} project${count !== 1 ? 's' : ''} selected`;
  });

  protected readonly selectedProjects = computed(() =>
    this.projects().filter((p) => this.selectedIds().has(p.id)),
  );

  private readonly elementRef = inject(ElementRef);

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: Event): void {
    const dropdown = (this.elementRef.nativeElement as HTMLElement).querySelector(
      '[data-dropdown]',
    );
    if (dropdown && !dropdown.contains(event.target as Node)) {
      this.isDropdownOpen.set(false);
    }
  }

  protected toggleDropdown(event: Event): void {
    event.stopPropagation();
    this.isDropdownOpen.update((open) => !open);
  }

  protected toggleItem(id: string): void {
    this.selectedIds.update((set) => {
      const next = new Set(set);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  protected removeProject(id: string): void {
    this.selectedIds.update((set) => {
      const next = new Set(set);
      next.delete(id);
      return next;
    });
  }

  protected onNext(): void {
    this.confirmed.emit(new Set(this.selectedIds()));
  }

  protected onCancel(): void {
    this.cancelled.emit();
  }
}
