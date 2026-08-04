import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  TemplateRef,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { ButtonComponent, ButtonVariant } from '@shared/ui-kit/button/button.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import type { IconName } from '@shared/ui-kit/icon/icon.component';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';

export interface CheckboxDropdownItem {
  id: string;
  name: string;
  disabled?: boolean;
}

/** Where the panel renders: 'anchor' (default) floats it near the trigger; 'external' renders
 *  nothing here — the panel content is exposed via `panelBody()` for the consumer to place
 *  wherever it needs (e.g. appended to the bottom of a modal). */
export type CheckboxDropdownPanelPlacement = 'anchor' | 'external';

/** Viewport margin kept clear around the panel, and its height when space allows. */
const PANEL_VIEWPORT_MARGIN = 16;
const PREFERRED_PANEL_HEIGHT = 480;

@Component({
  selector: 'auts-checkbox-dropdown',
  imports: [ButtonComponent, IconComponent, SearchBarComponent, NgTemplateOutlet],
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
  public readonly searchable = input<boolean>(false);
  public readonly panelPlacement = input<CheckboxDropdownPanelPlacement>('anchor');

  /** Emitted with the confirmed selection when the user clicks Apply Changes. */
  public readonly applied = output<Set<string>>();
  /** Emitted whenever the panel opens or closes. */
  public readonly openChange = output<boolean>();

  /** Panel content, exposed so a consumer using panelPlacement="external" can project it elsewhere. */
  public readonly panelBody = viewChild.required<TemplateRef<unknown>>('panelBodyTpl');

  protected readonly isOpen = signal(false);
  protected readonly draft = signal<Set<string>>(new Set());
  protected readonly openUpward = signal(false);
  protected readonly panelMaxHeight = signal(PREFERRED_PANEL_HEIGHT);
  protected readonly searchQuery = signal('');

  protected readonly filteredItems = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    if (!query) return this.items();
    return this.items().filter((item) => item.name.toLowerCase().includes(query));
  });

  protected readonly allSelected = computed(() => {
    const selectable = this.filteredItems().filter((item) => !item.disabled);
    return selectable.length > 0 && selectable.every((item) => this.draft().has(item.id));
  });

  protected readonly selectedCount = computed(
    () => this.items().filter((item) => !item.disabled && this.draft().has(item.id)).length,
  );

  private readonly elementRef = inject(ElementRef);

  /** With panelPlacement="external" the panel's DOM is projected into the consumer's own
   *  template (outside this element), so this contains() check can't tell inside from outside —
   *  the consumer owns click-away handling for that case instead. */
  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: Event): void {
    if (this.panelPlacement() === 'external') return;
    if (!this.elementRef.nativeElement.contains(event.target) && this.isOpen()) {
      this.isOpen.set(false);
      this.openChange.emit(false);
    }
  }

  protected toggle(): void {
    if (!this.isOpen()) {
      this.draft.set(new Set(this.selected()));
      this.searchQuery.set('');
      if (this.panelPlacement() === 'anchor') this.positionPanel();
    }
    this.isOpen.update((open) => !open);
    this.openChange.emit(this.isOpen());
  }

  protected setSearchQuery(query: string): void {
    this.searchQuery.set(query);
  }

  /** Flips the panel above the trigger and/or clamps its height so it never opens off-screen. */
  private positionPanel(): void {
    const rect = (this.elementRef.nativeElement as HTMLElement).getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom - PANEL_VIEWPORT_MARGIN;
    const spaceAbove = rect.top - PANEL_VIEWPORT_MARGIN;
    const openUpward = spaceBelow < PREFERRED_PANEL_HEIGHT && spaceAbove > spaceBelow;
    this.openUpward.set(openUpward);
    this.panelMaxHeight.set(
      Math.max(160, Math.min(PREFERRED_PANEL_HEIGHT, openUpward ? spaceAbove : spaceBelow)),
    );
  }

  protected toggleAll(): void {
    const visibleSelectableIds = new Set(
      this.filteredItems()
        .filter((i) => !i.disabled)
        .map((i) => i.id),
    );
    if (this.allSelected()) {
      this.draft.set(new Set([...this.draft()].filter((id) => !visibleSelectableIds.has(id))));
    } else {
      const next = new Set(this.draft());
      visibleSelectableIds.forEach((id) => next.add(id));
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
    this.openChange.emit(false);
  }
}
