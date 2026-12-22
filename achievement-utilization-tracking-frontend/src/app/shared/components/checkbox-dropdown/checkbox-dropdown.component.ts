import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  TemplateRef,
  computed,
  DestroyRef,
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

/** How the trigger looks: 'button' (default) is a regular button with a fixed-width panel;
 *  'field' looks like a form field (full width, chevron) with a panel as wide as the field. */
export type CheckboxDropdownAppearance = 'button' | 'field';

/** Viewport margin kept clear around the panel, and its height when space allows. */
const PANEL_VIEWPORT_MARGIN = 16;
const PREFERRED_PANEL_HEIGHT = 480;
/** Height a form-field panel wants beneath its field so search, options and footer all show. */
const FIELD_PANEL_HEIGHT = 420;
/** The smallest the panel is ever made, so search and the footer stay usable. */
const MIN_PANEL_HEIGHT = 160;
/** Chips shown in the 'field' trigger before the rest collapse into a "+N more" chip. */
const MAX_VISIBLE_CHIPS = 2;

let nextPanelId = 0;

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
  public readonly appearance = input<CheckboxDropdownAppearance>('button');
  public readonly hasError = input<boolean>(false);
  public readonly searchPlaceholder = input<string>('Search...');
  public readonly clearLabel = input<string>('Clear selected');
  public readonly showSelectedCount = input<boolean>(true);

  /** Emitted with the confirmed selection when the user clicks Apply Changes. */
  public readonly applied = output<Set<string>>();
  /** Emitted whenever the panel opens or closes. */
  public readonly openChange = output<boolean>();

  /** Panel content, exposed so a consumer using panelPlacement="external" can project it elsewhere. */
  public readonly panelBody = viewChild.required<TemplateRef<unknown>>('panelBodyTpl');

  protected readonly panelId = `checkbox-dropdown-panel-${nextPanelId++}`;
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

  /** Some, but not all, of the visible selectable items are ticked (Select All shows a dash). */
  protected readonly someSelected = computed(
    () =>
      !this.allSelected() &&
      this.filteredItems().some((item) => !item.disabled && this.draft().has(item.id)),
  );

  protected readonly selectedCount = computed(
    () => this.items().filter((item) => !item.disabled && this.draft().has(item.id)).length,
  );

  /** Committed selection shown as removable chips in the 'field' trigger (not the open draft). */
  protected readonly selectedChips = computed(() => {
    const selected = this.selected();
    return this.items().filter((item) => selected.has(item.id));
  });

  protected readonly visibleChips = computed(() =>
    this.selectedChips().slice(0, MAX_VISIBLE_CHIPS),
  );

  protected readonly hiddenChipCount = computed(() =>
    Math.max(0, this.selectedChips().length - MAX_VISIBLE_CHIPS),
  );

  private readonly elementRef = inject(ElementRef);
  /** The dialog nudged upward to make room for the open panel, put back when it closes. */
  private shiftedDialog: HTMLElement | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.restoreDialog());
  }

  /** With panelPlacement="external" the panel's DOM is projected into the consumer's own
   *  template (outside this element), so this contains() check can't tell inside from outside —
   *  the consumer owns click-away handling for that case instead. */
  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: Event): void {
    if (this.panelPlacement() === 'external') return;
    if (!this.elementRef.nativeElement.contains(event.target) && this.isOpen()) {
      this.isOpen.set(false);
      this.restoreDialog();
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
    if (!this.isOpen()) this.restoreDialog();
    this.openChange.emit(this.isOpen());
  }

  /** Removes one chip straight from the field: emits the new selection without opening the panel. */
  protected removeSelected(id: string, event: Event): void {
    event.stopPropagation();
    const next = new Set(this.selected());
    next.delete(id);
    if (this.isOpen()) {
      this.draft.update((draft) => new Set([...draft].filter((draftId) => draftId !== id)));
    }
    this.applied.emit(next);
  }

  protected setSearchQuery(query: string): void {
    this.searchQuery.set(query);
  }

  /** Flips the panel above the trigger and/or clamps its height so it never opens off-screen. */
  private positionPanel(): void {
    const rect = (this.elementRef.nativeElement as HTMLElement).getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom - PANEL_VIEWPORT_MARGIN;
    const spaceAbove = rect.top - PANEL_VIEWPORT_MARGIN;
    if (this.appearance() === 'field') {
      this.positionFieldPanel(rect);
      return;
    }
    const openUpward = spaceBelow < PREFERRED_PANEL_HEIGHT && spaceAbove > spaceBelow;
    this.openUpward.set(openUpward);
    this.panelMaxHeight.set(
      Math.max(
        MIN_PANEL_HEIGHT,
        Math.min(PREFERRED_PANEL_HEIGHT, openUpward ? spaceAbove : spaceBelow),
      ),
    );
  }

  /**
   * A form-field panel always opens beneath its field. When the page below the field is too short
   * for the whole panel, the dialog holding the field is nudged upward (never past the top of the
   * viewport) to make room, and the panel height is capped to what is left so the option list
   * scrolls rather than the panel running off the screen.
   */
  private positionFieldPanel(rect: DOMRect): void {
    this.openUpward.set(false);
    let spaceBelow = window.innerHeight - rect.bottom - PANEL_VIEWPORT_MARGIN;
    const dialog = (this.elementRef.nativeElement as HTMLElement).closest('dialog');
    if (dialog && spaceBelow < FIELD_PANEL_HEIGHT) {
      const room = Math.max(0, dialog.getBoundingClientRect().top - PANEL_VIEWPORT_MARGIN);
      const shift = Math.min(FIELD_PANEL_HEIGHT - spaceBelow, room);
      if (shift > 0) {
        dialog.style.translate = `0 -${shift}px`;
        this.shiftedDialog = dialog;
        spaceBelow += shift;
      }
    }
    this.panelMaxHeight.set(
      Math.max(MIN_PANEL_HEIGHT, Math.min(PREFERRED_PANEL_HEIGHT, spaceBelow)),
    );
  }

  /** Puts the dialog back where it was after the panel nudged it upward. */
  private restoreDialog(): void {
    if (!this.shiftedDialog) return;
    this.shiftedDialog.style.translate = '';
    this.shiftedDialog = null;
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
    this.restoreDialog();
    this.openChange.emit(false);
  }
}
