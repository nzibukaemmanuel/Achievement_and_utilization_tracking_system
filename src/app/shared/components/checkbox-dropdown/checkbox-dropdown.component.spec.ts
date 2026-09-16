import { TestBed } from '@angular/core/testing';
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
