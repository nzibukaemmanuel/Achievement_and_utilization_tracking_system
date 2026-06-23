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
  disabled?: boolean;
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

  protected readonly allSelected = computed(() => {
    const selectable = this.items().filter((item) => !item.disabled);
    return selectable.length > 0 && selectable.every((item) => this.draft().has(item.id));
  });

  protected readonly selectedCount = computed(
    () => this.items().filter((item) => !item.disabled && this.draft().has(item.id)).length,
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
    const disabledIds = new Set(
      this.items()
        .filter((i) => i.disabled)
        .map((i) => i.id),
    );
    if (this.allSelected()) {
      this.draft.set(new Set([...this.draft()].filter((id) => disabledIds.has(id))));
    } else {
      const next = new Set(this.draft());
      this.items()
        .filter((i) => !i.disabled)
        .forEach((i) => next.add(i.id));
      this.draft.set(next);
    }
  }

  protected toggleItem(id: string): void {
    const item = this.items().find((i) => i.id === id);
    if (item?.disabled) return;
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
    const disabledIds = new Set(
      this.items()
        .filter((i) => i.disabled)
        .map((i) => i.id),
    );
    this.draft.set(new Set([...this.draft()].filter((id) => disabledIds.has(id))));
  }

  protected applyChanges(): void {
    this.applied.emit(new Set(this.draft()));
    this.isOpen.set(false);
  }
}
