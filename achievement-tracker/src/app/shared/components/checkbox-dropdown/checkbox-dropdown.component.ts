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
import { ButtonComponent, ButtonVariant } from '@shared/ui-kit/button/button.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import type { IconName } from '@shared/ui-kit/icon/icon.component';

export interface CheckboxDropdownItem {
  id: string;
  name: string;
}

@Component({
  selector: 'auts-checkbox-dropdown',
  imports: [ButtonComponent, IconComponent],
  templateUrl: './checkbox-dropdown.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckboxDropdownComponent {
  public readonly triggerLabel = input.required<string>();
  public readonly triggerIcon = input<IconName | ''>('');
  public readonly triggerIconSize = input<number>(14);
  public readonly triggerVariant = input<ButtonVariant>('secondary');
  public readonly items = input.required<readonly CheckboxDropdownItem[]>();
  /** Selected IDs to pre-populate the draft when the dropdown opens. */
  public readonly selected = input<Set<string>>(new Set());

  /** Emitted with the confirmed selection when the user clicks Apply Changes. */
  public readonly applied = output<Set<string>>();

  protected readonly isOpen = signal(false);
  protected readonly draft = signal<Set<string>>(new Set());

  protected readonly allSelected = computed(
    () => this.items().length > 0 && this.items().every((item) => this.draft().has(item.id)),
  );

  protected readonly selectedCount = computed(
    () => this.items().filter((item) => this.draft().has(item.id)).length,
  );

  private readonly elementRef = inject(ElementRef);

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: Event): void {
    if (!this.elementRef.nativeElement.contains(event.target)) {
      this.isOpen.set(false);
    }
  }

  protected toggle(): void {
    if (!this.isOpen()) {
      this.draft.set(new Set(this.selected()));
    }
    this.isOpen.update((open) => !open);
  }

  protected toggleAll(): void {
    if (this.allSelected()) {
      this.draft.set(new Set());
    } else {
      this.draft.set(new Set(this.items().map((item) => item.id)));
    }
  }

  protected toggleItem(id: string): void {
    this.draft.update((set) => {
      const next = new Set(set);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  protected clearSelection(): void {
    this.draft.set(new Set());
  }

  protected applyChanges(): void {
    this.applied.emit(new Set(this.draft()));
    this.isOpen.set(false);
  }
}
