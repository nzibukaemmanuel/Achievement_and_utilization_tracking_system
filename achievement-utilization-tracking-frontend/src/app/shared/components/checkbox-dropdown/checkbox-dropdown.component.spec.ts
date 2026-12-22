import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { CheckboxDropdownComponent } from './checkbox-dropdown.component';

const ITEMS = [
  { id: 'm-1', name: 'Quality' },
  { id: 'm-2', name: 'Delivery' },
  { id: 'm-3', name: 'Innovation' },
];

describe('CheckboxDropdownComponent', () => {
  const create = (selected: Set<string> = new Set(), searchable = false) => {
    const fixture = TestBed.createComponent(CheckboxDropdownComponent);
    fixture.componentRef.setInput('triggerLabel', 'Add Metrics');
    fixture.componentRef.setInput('items', ITEMS);
    fixture.componentRef.setInput('selected', selected);
    fixture.componentRef.setInput('searchable', searchable);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [CheckboxDropdownComponent],
      providers: [provideRouter([])],
    });
  });

  afterEach(() => vi.clearAllMocks());

  describe('toggle()', () => {
    it('opens the dropdown and initialises draft from selected input', () => {
      const fixture = create(new Set(['m-1']));
      fixture.componentInstance['toggle']();
      expect(fixture.componentInstance['isOpen']()).toBe(true);
      expect(fixture.componentInstance['draft']().has('m-1')).toBe(true);
    });

    it('closes the dropdown when already open', () => {
      const fixture = create();
      fixture.componentInstance['isOpen'].set(true);
      fixture.componentInstance['toggle']();
      expect(fixture.componentInstance['isOpen']()).toBe(false);
    });

    it('does not reset draft when closing', () => {
      const fixture = create();
      fixture.componentInstance['isOpen'].set(true);
      fixture.componentInstance['draft'].set(new Set(['m-2']));
      fixture.componentInstance['toggle']();
      // draft should still hold m-2 (not reset on close)
      expect(fixture.componentInstance['draft']().has('m-2')).toBe(true);
    });

    it('emits openChange with the new open state', () => {
      const fixture = create();
      const emitted: boolean[] = [];
      fixture.componentInstance.openChange.subscribe((v) => emitted.push(v));

      fixture.componentInstance['toggle'](); // open
      fixture.componentInstance['toggle'](); // close

      expect(emitted).toEqual([true, false]);
    });
  });

  describe('toggleAll()', () => {
    it('selects all items when none are selected', () => {
      const fixture = create();
      fixture.componentInstance['toggleAll']();
      expect(fixture.componentInstance['draft']().size).toBe(3);
    });

    it('clears all items when all are selected', () => {
      const fixture = create(new Set(['m-1', 'm-2', 'm-3']));
      fixture.componentInstance['isOpen'].set(true); // open to init draft
      fixture.componentInstance['toggle'](); // this sets draft from selected, then closes
      fixture.componentInstance['toggle'](); // opens again with draft reset
      fixture.componentInstance['draft'].set(new Set(['m-1', 'm-2', 'm-3']));
      fixture.componentInstance['toggleAll']();
      expect(fixture.componentInstance['draft']().size).toBe(0);
    });
  });

  describe('toggleItem()', () => {
    it('adds an item to the draft', () => {
      const fixture = create();
      fixture.componentInstance['toggleItem']('m-1');
      expect(fixture.componentInstance['draft']().has('m-1')).toBe(true);
    });

    it('removes an item already in the draft', () => {
      const fixture = create();
      fixture.componentInstance['draft'].set(new Set(['m-1']));
      fixture.componentInstance['toggleItem']('m-1');
      expect(fixture.componentInstance['draft']().has('m-1')).toBe(false);
    });
  });

  describe('clearSelection()', () => {
    it('empties the draft', () => {
      const fixture = create();
      fixture.componentInstance['draft'].set(new Set(['m-1', 'm-2']));
      fixture.componentInstance['clearSelection']();
      expect(fixture.componentInstance['draft']().size).toBe(0);
    });
  });

  describe('applyChanges()', () => {
    it('emits the current draft and closes the dropdown', () => {
      const fixture = create();
      const emitted: Set<string>[] = [];
      fixture.componentInstance.applied.subscribe((s) => emitted.push(s));

      fixture.componentInstance['draft'].set(new Set(['m-1', 'm-3']));
      fixture.componentInstance['isOpen'].set(true);
      fixture.componentInstance['applyChanges']();

      expect(emitted).toHaveLength(1);
      expect(emitted[0]).toEqual(new Set(['m-1', 'm-3']));
      expect(fixture.componentInstance['isOpen']()).toBe(false);
    });

    it('emits openChange(false)', () => {
      const fixture = create();
      const emitted: boolean[] = [];
      fixture.componentInstance.openChange.subscribe((v) => emitted.push(v));

      fixture.componentInstance['isOpen'].set(true);
      fixture.componentInstance['applyChanges']();

      expect(emitted).toEqual([false]);
    });
  });

  describe('allSelected computed', () => {
    it('is false when no items are in the draft', () => {
      const fixture = create();
      expect(fixture.componentInstance['allSelected']()).toBe(false);
    });

    it('is true when all items are in the draft', () => {
      const fixture = create();
      fixture.componentInstance['draft'].set(new Set(['m-1', 'm-2', 'm-3']));
      expect(fixture.componentInstance['allSelected']()).toBe(true);
    });

    it('is false when only some items are in the draft', () => {
      const fixture = create();
      fixture.componentInstance['draft'].set(new Set(['m-1']));
      expect(fixture.componentInstance['allSelected']()).toBe(false);
    });
  });

  describe('someSelected computed', () => {
    it('is false when nothing or everything is selected', () => {
      const fixture = create();
      expect(fixture.componentInstance['someSelected']()).toBe(false);
      fixture.componentInstance['draft'].set(new Set(['m-1', 'm-2', 'm-3']));
      expect(fixture.componentInstance['someSelected']()).toBe(false);
    });

    it('is true when only some items are selected, and Select All shows the dash', () => {
      const fixture = create();
      fixture.componentInstance['isOpen'].set(true);
      fixture.componentInstance['draft'].set(new Set(['m-1']));
      fixture.detectChanges();
      expect(fixture.componentInstance['someSelected']()).toBe(true);
      const selectAll = fixture.nativeElement.querySelector('input[type="checkbox"]');
      expect(selectAll.indeterminate).toBe(true);
    });
  });

  describe('field appearance', () => {
    const createField = (selected: Set<string> = new Set()) => {
      const fixture = TestBed.createComponent(CheckboxDropdownComponent);
      fixture.componentRef.setInput('triggerLabel', 'Select frameworks');
      fixture.componentRef.setInput('items', ITEMS);
      fixture.componentRef.setInput('selected', selected);
      fixture.componentRef.setInput('appearance', 'field');
      fixture.componentRef.setInput('searchable', true);
      fixture.componentRef.setInput('searchPlaceholder', 'Search options');
      fixture.componentRef.setInput('clearLabel', 'Clear all');
      fixture.componentRef.setInput('showSelectedCount', false);
      fixture.detectChanges();
      return fixture;
    };

    it('renders a full-width field trigger with the label and a chevron', () => {
      const fixture = createField();
      const trigger = fixture.nativeElement.querySelector('button[aria-haspopup="dialog"]');
      expect(trigger.getAttribute('aria-label')).toBe('Select frameworks');
      expect(trigger.parentElement.classList).toContain('w-full');
      expect(trigger.parentElement.textContent.trim()).toBe('Select frameworks');
      expect(fixture.nativeElement.querySelector('auts-icon')).toBeTruthy();
    });

    it('links the trigger to the panel through aria-controls', () => {
      const fixture = createField();
      const trigger = fixture.nativeElement.querySelector('button[aria-haspopup="dialog"]');
      fixture.componentInstance['toggle']();
      fixture.detectChanges();
      const panel = fixture.nativeElement.querySelector(
        `#${trigger.getAttribute('aria-controls')}`,
      );
      expect(panel).toBeTruthy();
    });

    describe('selected chips', () => {
      const chipTexts = (fixture: ReturnType<typeof createField>) =>
        Array.from(
          fixture.nativeElement.querySelectorAll(
            'button[aria-label^="Remove "]',
          ) as NodeListOf<Element>,
        ).map((el) => el.getAttribute('aria-label'));

      it('shows each selected item as a chip with a remove button instead of the placeholder', () => {
        const fixture = createField(new Set(['m-1', 'm-2']));
        expect(chipTexts(fixture)).toEqual(['Remove Quality', 'Remove Delivery']);
        expect(fixture.nativeElement.textContent).toContain('Quality');
        expect(fixture.nativeElement.textContent).not.toContain('Select frameworks');
        expect(fixture.nativeElement.textContent).not.toContain('more');
      });

      it('shows the first two chips and collapses the rest into "+N more"', () => {
        const fixture = createField(new Set(['m-1', 'm-2', 'm-3']));
        expect(chipTexts(fixture)).toEqual(['Remove Quality', 'Remove Delivery']);
        expect(fixture.nativeElement.textContent).toContain('+1 more');
      });

      it('removes a chip without opening the panel and emits the remaining selection', () => {
        const fixture = createField(new Set(['m-1', 'm-2']));
        const applied = vi.fn();
        fixture.componentInstance.applied.subscribe(applied);
        const remove = fixture.nativeElement.querySelector('button[aria-label="Remove Quality"]');
        remove.click();
        fixture.detectChanges();
        expect(applied).toHaveBeenCalledWith(new Set(['m-2']));
        expect(fixture.componentInstance['isOpen']()).toBe(false);
      });
    });

    it('keeps the open panel in sync when a chip is removed', () => {
      const fixture = createField(new Set(['m-1', 'm-2']));
      fixture.componentInstance['toggle']();
      fixture.detectChanges();
      expect(fixture.componentInstance['draft']().has('m-1')).toBe(true);

      fixture.nativeElement.querySelector('button[aria-label="Remove Quality"]').click();

      expect(fixture.componentInstance['draft']().has('m-1')).toBe(false);
      expect(fixture.componentInstance['draft']().has('m-2')).toBe(true);
      expect(fixture.componentInstance['isOpen']()).toBe(true);
    });

    it('opens when the field is clicked and reports aria-expanded', () => {
      const fixture = createField();
      const trigger = fixture.nativeElement.querySelector('button[aria-haspopup="dialog"]');
      expect(trigger.getAttribute('aria-expanded')).toBe('false');
      trigger.click();
      fixture.detectChanges();
      expect(fixture.componentInstance['isOpen']()).toBe(true);
      expect(trigger.getAttribute('aria-expanded')).toBe('true');
    });

    it('uses the custom search placeholder, clear label and hides the selected count', () => {
      const fixture = createField(new Set(['m-1']));
      fixture.componentInstance['toggle']();
      fixture.detectChanges();
      const text = fixture.nativeElement.textContent;
      expect(fixture.nativeElement.querySelector('input[type="text"]').placeholder).toBe(
        'Search options',
      );
      expect(text).toContain('Clear all');
      expect(text).not.toContain('Selected Options');
    });

    it('makes the panel as wide as the field instead of a fixed width', () => {
      const fixture = createField();
      fixture.componentInstance['toggle']();
      fixture.detectChanges();
      const panel = fixture.nativeElement.querySelector('div.absolute');
      expect(panel.classList).toContain('inset-x-0');
      expect(panel.classList).not.toContain('w-96');
    });

    it('opens beneath the field when there is room below it', () => {
      const fixture = createField();
      const host = fixture.nativeElement as HTMLElement;
      vi.spyOn(host, 'getBoundingClientRect').mockReturnValue({ top: 100, bottom: 144 } as DOMRect);
      fixture.componentInstance['toggle']();
      fixture.detectChanges();
      expect(fixture.componentInstance['openUpward']()).toBe(false);
      const panel = host.querySelector('div.absolute') as HTMLElement;
      expect(panel.classList).toContain('top-full');
      expect(panel.classList).not.toContain('bottom-full');
    });

    it('still opens beneath the field with little room below, capping its height to fit', () => {
      const fixture = createField();
      const host = fixture.nativeElement as HTMLElement;
      vi.spyOn(host, 'getBoundingClientRect').mockReturnValue({
        top: window.innerHeight - 100,
        bottom: window.innerHeight - 56,
      } as DOMRect);
      fixture.componentInstance['toggle']();
      fixture.detectChanges();
      expect(fixture.componentInstance['openUpward']()).toBe(false);
      // window.innerHeight - 56 is the field bottom; 56 - 16 margin = 40 left, so the floor applies.
      expect(fixture.componentInstance['panelMaxHeight']()).toBe(160);
      const panel = host.querySelector('div.absolute') as HTMLElement;
      expect(panel.classList).toContain('top-full');
    });

    describe('inside a dialog', () => {
      const createInDialog = (dialogTop: number, fieldBottom: number) => {
        const fixture = createField();
        const host = fixture.nativeElement as HTMLElement;
        const dialog = document.createElement('dialog');
        host.parentElement?.appendChild(dialog);
        dialog.appendChild(host);
        vi.spyOn(dialog, 'getBoundingClientRect').mockReturnValue({ top: dialogTop } as DOMRect);
        vi.spyOn(host, 'getBoundingClientRect').mockReturnValue({
          top: fieldBottom - 44,
          bottom: fieldBottom,
        } as DOMRect);
        return { fixture, dialog };
      };

      it('leaves the dialog where it is when the panel fits below the field', () => {
        const { fixture, dialog } = createInDialog(100, 200);
        fixture.componentInstance['toggle']();
        expect(dialog.style.translate).toBe('');
        expect(fixture.componentInstance['panelMaxHeight']()).toBe(480);
      });

      it('nudges the dialog up to make room when the page below the field is short', () => {
        const fieldBottom = window.innerHeight - 200;
        const { fixture, dialog } = createInDialog(300, fieldBottom);
        fixture.componentInstance['toggle']();
        // 200 - 16 margin = 184 free below; the panel wants 420, so the dialog moves up 236.
        expect(dialog.style.translate).toBe('0 -236px');
        expect(fixture.componentInstance['openUpward']()).toBe(false);
        expect(fixture.componentInstance['panelMaxHeight']()).toBe(420);
      });

      it('never moves the dialog above the top of the viewport', () => {
        const fieldBottom = window.innerHeight - 100;
        const { fixture, dialog } = createInDialog(60, fieldBottom);
        fixture.componentInstance['toggle']();
        // Only 60 - 16 = 44px of room above the dialog.
        expect(dialog.style.translate).toBe('0 -44px');
      });

      it('puts the dialog back when the panel closes', () => {
        const fieldBottom = window.innerHeight - 200;
        const { fixture, dialog } = createInDialog(300, fieldBottom);
        fixture.componentInstance['toggle']();
        expect(dialog.style.translate).not.toBe('');
        fixture.componentInstance['toggle']();
        expect(dialog.style.translate).toBe('');
      });

      it('puts the dialog back when the selection is applied', () => {
        const fieldBottom = window.innerHeight - 200;
        const { fixture, dialog } = createInDialog(300, fieldBottom);
        fixture.componentInstance['toggle']();
        fixture.componentInstance['applyChanges']();
        expect(dialog.style.translate).toBe('');
      });

      it('puts the dialog back when the component is destroyed while open', () => {
        const fieldBottom = window.innerHeight - 200;
        const { fixture, dialog } = createInDialog(300, fieldBottom);
        fixture.componentInstance['toggle']();
        fixture.destroy();
        expect(dialog.style.translate).toBe('');
      });
    });

    it('lets only the option list scroll so search and the footer stay in view', () => {
      const fixture = createField();
      fixture.componentInstance['toggle']();
      fixture.detectChanges();
      const panel = fixture.nativeElement.querySelector('div.absolute') as HTMLElement;
      const list = panel.querySelector('div.overflow-y-auto') as HTMLElement;
      expect(panel.classList).toContain('overflow-hidden');
      expect(list.classList).toContain('min-h-0');
      expect(list.classList).toContain('flex-1');
    });

    describe('with a long option list', () => {
      const MANY = Array.from({ length: 40 }, (_, i) => ({ id: `f-${i}`, name: `Framework ${i}` }));

      const openWithMany = () => {
        const fixture = createField();
        fixture.componentRef.setInput('items', MANY);
        fixture.componentInstance['toggle']();
        fixture.detectChanges();
        const panel = fixture.nativeElement.querySelector('div.absolute') as HTMLElement;
        const list = panel.querySelector('div.overflow-y-auto') as HTMLElement;
        return { fixture, panel, list };
      };

      it('puts every option in one bounded, scrollable list', () => {
        const { list } = openWithMany();
        expect(list.querySelectorAll('input[type="checkbox"]')).toHaveLength(40);
        expect(list.classList).toContain('max-h-64');
        expect(list.classList).toContain('overflow-y-auto');
      });

      it('keeps the search box, Select All and footer outside the scrolling list', () => {
        const { panel, list } = openWithMany();
        expect(list.querySelector('auts-search-bar')).toBeNull();
        expect(list.textContent).not.toContain('Select All');
        expect(list.textContent).not.toContain('Apply Changes');
        expect(panel.querySelector('auts-search-bar')).not.toBeNull();
        expect(panel.textContent).toContain('Apply Changes');
      });

      it('caps the panel height so the list scrolls instead of the panel growing', () => {
        const { fixture, panel } = openWithMany();
        const max = fixture.componentInstance['panelMaxHeight']();
        expect(max).not.toBeNull();
        expect(max as number).toBeLessThanOrEqual(480);
        expect(panel.style.maxHeight).toBe(`${max}px`);
      });
    });

    it('still flips the default button panel above when there is no room below', () => {
      const fixture = create();
      const host = fixture.nativeElement as HTMLElement;
      vi.spyOn(host, 'getBoundingClientRect').mockReturnValue({
        top: window.innerHeight - 100,
        bottom: window.innerHeight - 56,
      } as DOMRect);
      fixture.componentInstance['toggle']();
      expect(fixture.componentInstance['openUpward']()).toBe(true);
    });

    it('opens from the default button trigger and ticks everything via Select All', () => {
      const fixture = create();
      fixture.debugElement.query(By.css('auts-button')).triggerEventHandler('clicked');
      fixture.detectChanges();
      expect(fixture.componentInstance['isOpen']()).toBe(true);

      const selectAll = fixture.nativeElement.querySelector('input[type="checkbox"]');
      selectAll.dispatchEvent(new Event('change'));
      expect(fixture.componentInstance['draft']().size).toBe(3);
    });

    it('keeps the original button trigger and fixed-width panel by default', () => {
      const fixture = create();
      fixture.componentInstance['toggle']();
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('button[aria-haspopup="dialog"]')).toBeNull();
      const panel = fixture.nativeElement.querySelector('div.absolute');
      expect(panel.classList).toContain('w-96');
      expect(fixture.nativeElement.textContent).toContain('Selected Options(0)');
      expect(fixture.nativeElement.textContent).toContain('Clear selected');
    });
  });

  describe('selectedCount computed', () => {
    it('returns 0 when draft is empty', () => {
      const fixture = create();
      expect(fixture.componentInstance['selectedCount']()).toBe(0);
    });

    it('returns the number of selected items', () => {
      const fixture = create();
      fixture.componentInstance['draft'].set(new Set(['m-1', 'm-2']));
      expect(fixture.componentInstance['selectedCount']()).toBe(2);
    });
  });

  describe('search (default off)', () => {
    it('does not render a search input when searchable is false', () => {
      const fixture = create();
      fixture.componentInstance['isOpen'].set(true);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('input[type="text"]')).toBeNull();
    });

    it('toggleAll still selects every item when searchable is false', () => {
      const fixture = create();
      fixture.componentInstance['toggleAll']();
      expect(fixture.componentInstance['draft']().size).toBe(3);
    });
  });

  describe('search (searchable=true)', () => {
    it('renders a search input', () => {
      const fixture = create(new Set(), true);
      fixture.componentInstance['isOpen'].set(true);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('input[type="text"]')).not.toBeNull();
    });

    it('filteredItems returns everything when the query is empty', () => {
      const fixture = create(new Set(), true);
      expect(fixture.componentInstance['filteredItems']()).toEqual(ITEMS);
    });

    it('filteredItems filters by name case-insensitively', () => {
      const fixture = create(new Set(), true);
      fixture.componentInstance['setSearchQuery']('deliv');
      expect(fixture.componentInstance['filteredItems']()).toEqual([
        { id: 'm-2', name: 'Delivery' },
      ]);
    });

    it('resets the search query when the dropdown is reopened', () => {
      const fixture = create(new Set(), true);
      fixture.componentInstance['toggle'](); // open
      fixture.componentInstance['setSearchQuery']('quality');
      fixture.componentInstance['toggle'](); // close
      fixture.componentInstance['toggle'](); // reopen
      expect(fixture.componentInstance['searchQuery']()).toBe('');
    });

    it('allSelected only considers the currently-filtered items', () => {
      const fixture = create(new Set(), true);
      fixture.componentInstance['setSearchQuery']('deliv');
      fixture.componentInstance['draft'].set(new Set(['m-2']));
      expect(fixture.componentInstance['allSelected']()).toBe(true);
    });

    it('toggleAll only selects the currently-filtered items, leaving others untouched', () => {
      const fixture = create(new Set(), true);
      fixture.componentInstance['draft'].set(new Set(['m-1']));
      fixture.componentInstance['setSearchQuery']('deliv');
      fixture.componentInstance['toggleAll']();
      expect(fixture.componentInstance['draft']()).toEqual(new Set(['m-1', 'm-2']));
    });

    it('toggleAll only clears the currently-filtered items, leaving others untouched', () => {
      const fixture = create(new Set(), true);
      fixture.componentInstance['draft'].set(new Set(['m-1', 'm-2']));
      fixture.componentInstance['setSearchQuery']('deliv');
      fixture.componentInstance['toggleAll']();
      expect(fixture.componentInstance['draft']()).toEqual(new Set(['m-1']));
    });
  });

  describe('onDocumentClick()', () => {
    it('closes the dropdown when clicking outside', () => {
      const fixture = create();
      fixture.componentInstance['isOpen'].set(true);
      const emitted: boolean[] = [];
      fixture.componentInstance.openChange.subscribe((v) => emitted.push(v));
      const outside = document.createElement('div');
      document.body.appendChild(outside);
      const event = new MouseEvent('click');
      Object.defineProperty(event, 'target', { value: outside, writable: false });
      fixture.componentInstance['onDocumentClick'](event);
      expect(fixture.componentInstance['isOpen']()).toBe(false);
      expect(emitted).toEqual([false]);
      document.body.removeChild(outside);
    });

    it('keeps dropdown open when clicking inside', () => {
      const fixture = create();
      fixture.componentInstance['isOpen'].set(true);
      const inside = fixture.nativeElement as HTMLElement;
      const event = new MouseEvent('click');
      Object.defineProperty(event, 'target', { value: inside, writable: false });
      fixture.componentInstance['onDocumentClick'](event);
      expect(fixture.componentInstance['isOpen']()).toBe(true);
    });

    it('closes dropdown via DOM event dispatch (covers host listener handler)', () => {
      const fixture = create();
      fixture.componentInstance['isOpen'].set(true);
      const outside = document.createElement('div');
      document.body.appendChild(outside);
      outside.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      fixture.detectChanges();
      expect(fixture.componentInstance['isOpen']()).toBe(false);
      document.body.removeChild(outside);
    });
  });
});
