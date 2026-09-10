import { TestBed } from '@angular/core/testing';
import { DropdownFilterComponent } from './dropdown-filter.component';

const OPTIONS = [
  { value: 'client', label: 'Client' },
  { value: 'internal', label: 'Internal' },
];

const key = (k: string): KeyboardEvent =>
  new KeyboardEvent('keydown', { key: k, cancelable: true });

describe('DropdownFilterComponent', () => {
  const create = (selectedValue = '') => {
    const fixture = TestBed.createComponent(DropdownFilterComponent);
    fixture.componentRef.setInput('options', OPTIONS);
    fixture.componentRef.setInput('selectedValue', selectedValue);
    fixture.detectChanges();
    return fixture;
  };

  const getTrigger = (fixture: ReturnType<typeof create>): HTMLElement =>
    fixture.nativeElement.querySelector('[role="combobox"]');

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [DropdownFilterComponent] });
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.clearAllMocks();
    vi.useRealTimers();
  });

  describe('selectedLabel computed', () => {
    it('returns the placeholder when nothing is selected', () => {
      const fixture = create();
      expect(fixture.componentInstance['selectedLabel']()).toBe('Filter');
    });

    it('returns the custom placeholder when set', () => {
      const fixture = TestBed.createComponent(DropdownFilterComponent);
      fixture.componentRef.setInput('options', OPTIONS);
      fixture.componentRef.setInput('placeholder', 'Project type');
      fixture.componentRef.setInput('selectedValue', '');
      fixture.detectChanges();
      expect(fixture.componentInstance['selectedLabel']()).toBe('Project type');
    });

    it('returns the label of the selected option', () => {
      const fixture = create('client');
      expect(fixture.componentInstance['selectedLabel']()).toBe('Client');
    });

    it('returns placeholder when selected value does not match any option', () => {
      const fixture = create('unknown');
      expect(fixture.componentInstance['selectedLabel']()).toBe('Filter');
    });
  });

  describe('trigger click target', () => {
    it('opens the dropdown when clicking anywhere on the trigger, including its padding', () => {
      const fixture = create();
      const trigger = getTrigger(fixture);
      trigger.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      fixture.detectChanges();
      expect(fixture.componentInstance['dropdownOpen']()).toBe(true);
    });

    it('closes the dropdown on a second click', () => {
      const fixture = create();
      const trigger = getTrigger(fixture);
      trigger.click();
      fixture.detectChanges();
      trigger.click();
      fixture.detectChanges();
      expect(fixture.componentInstance['dropdownOpen']()).toBe(false);
    });

    it('highlights the currently selected option when opened', () => {
      const fixture = create('internal');
      getTrigger(fixture).click();
      fixture.detectChanges();
      expect(fixture.componentInstance['highlightedIndex']()).toBe(1);
    });
  });

  describe('closeDropdown()', () => {
    it('closes the dropdown and clears the highlighted index', () => {
      const fixture = create();
      fixture.componentInstance['dropdownOpen'].set(true);
      fixture.componentInstance['highlightedIndex'].set(1);
      fixture.componentInstance['closeDropdown']();
      expect(fixture.componentInstance['dropdownOpen']()).toBe(false);
      expect(fixture.componentInstance['highlightedIndex']()).toBe(-1);
    });
  });

  describe('selectOption()', () => {
    it('sets the selected value and closes the dropdown', () => {
      const fixture = create();
      fixture.componentInstance['dropdownOpen'].set(true);
      fixture.componentInstance['selectOption']('internal');
      expect(fixture.componentInstance.selectedValue()).toBe('internal');
      expect(fixture.componentInstance['dropdownOpen']()).toBe(false);
    });
  });

  describe('keyboard navigation', () => {
    it('ArrowDown opens the dropdown when closed', () => {
      const fixture = create();
      getTrigger(fixture).dispatchEvent(key('ArrowDown'));
      fixture.detectChanges();
      expect(fixture.componentInstance['dropdownOpen']()).toBe(true);
    });

    it('ArrowDown then ArrowDown moves the highlight forward and wraps', () => {
      const fixture = create();
      const trigger = getTrigger(fixture);
      trigger.dispatchEvent(key('ArrowDown'));
      fixture.detectChanges();
      expect(fixture.componentInstance['highlightedIndex']()).toBe(0);
      trigger.dispatchEvent(key('ArrowDown'));
      fixture.detectChanges();
      expect(fixture.componentInstance['highlightedIndex']()).toBe(1);
      trigger.dispatchEvent(key('ArrowDown'));
      fixture.detectChanges();
      expect(fixture.componentInstance['highlightedIndex']()).toBe(0);
    });

    it('ArrowUp wraps to the last option from the first', () => {
      const fixture = create();
      const trigger = getTrigger(fixture);
      trigger.dispatchEvent(key('ArrowDown'));
      fixture.detectChanges();
      trigger.dispatchEvent(key('ArrowUp'));
      fixture.detectChanges();
      expect(fixture.componentInstance['highlightedIndex']()).toBe(1);
    });

    it('Home and End jump to the first and last option', () => {
      const fixture = create();
      const trigger = getTrigger(fixture);
      trigger.dispatchEvent(key('ArrowDown'));
      fixture.detectChanges();
      trigger.dispatchEvent(key('End'));
      fixture.detectChanges();
      expect(fixture.componentInstance['highlightedIndex']()).toBe(1);
      trigger.dispatchEvent(key('Home'));
      fixture.detectChanges();
      expect(fixture.componentInstance['highlightedIndex']()).toBe(0);
    });

    it('Enter selects the highlighted option and closes the dropdown', () => {
      const fixture = create();
      const trigger = getTrigger(fixture);
      trigger.dispatchEvent(key('ArrowDown'));
      fixture.detectChanges();
      trigger.dispatchEvent(key('ArrowDown'));
      fixture.detectChanges();
      trigger.dispatchEvent(key('Enter'));
      fixture.detectChanges();
      expect(fixture.componentInstance.selectedValue()).toBe('internal');
      expect(fixture.componentInstance['dropdownOpen']()).toBe(false);
    });

    it('Escape closes the dropdown without changing the selection', () => {
      const fixture = create('client');
      const trigger = getTrigger(fixture);
      trigger.dispatchEvent(key('ArrowDown'));
      fixture.detectChanges();
      trigger.dispatchEvent(key('Escape'));
      fixture.detectChanges();
      expect(fixture.componentInstance['dropdownOpen']()).toBe(false);
      expect(fixture.componentInstance.selectedValue()).toBe('client');
    });

    it('Tab closes the dropdown', () => {
      const fixture = create();
      const trigger = getTrigger(fixture);
      trigger.dispatchEvent(key('ArrowDown'));
      fixture.detectChanges();
      trigger.dispatchEvent(key('Tab'));
      fixture.detectChanges();
      expect(fixture.componentInstance['dropdownOpen']()).toBe(false);
    });

    it('typeahead selects the first matching option when closed', () => {
      const fixture = create();
      const trigger = getTrigger(fixture);
      trigger.dispatchEvent(key('i'));
      fixture.detectChanges();
      expect(fixture.componentInstance.selectedValue()).toBe('internal');
    });

    it('typeahead highlights (without selecting) the matching option when open', () => {
      const fixture = create();
      const trigger = getTrigger(fixture);
      trigger.dispatchEvent(key('ArrowDown'));
      fixture.detectChanges();
      trigger.dispatchEvent(key('i'));
      fixture.detectChanges();
      expect(fixture.componentInstance['highlightedIndex']()).toBe(1);
      expect(fixture.componentInstance.selectedValue()).toBe('');
    });
  });

  describe('openUpward', () => {
    it('opens the panel downward by default', () => {
      const fixture = create();
      fixture.componentInstance['dropdownOpen'].set(true);
      fixture.detectChanges();
      const panel = fixture.nativeElement.querySelector('[role="listbox"]') as HTMLElement;
      expect(panel.classList.contains('top-full')).toBe(true);
      expect(panel.classList.contains('bottom-full')).toBe(false);
    });

    it('opens the panel upward when openUpward is true', () => {
      const fixture = TestBed.createComponent(DropdownFilterComponent);
      fixture.componentRef.setInput('options', OPTIONS);
      fixture.componentRef.setInput('openUpward', true);
      fixture.detectChanges();
      fixture.componentInstance['dropdownOpen'].set(true);
      fixture.detectChanges();
      const panel = fixture.nativeElement.querySelector('[role="listbox"]') as HTMLElement;
      expect(panel.classList.contains('bottom-full')).toBe(true);
      expect(panel.classList.contains('top-full')).toBe(false);
    });
  });

  describe('triggerHeight', () => {
    it('defaults the trigger container to h-11', () => {
      const fixture = create();
      const container = fixture.nativeElement.querySelector('.dropdown-button') as HTMLElement;
      expect(container.classList.contains('h-11')).toBe(true);
    });

    it('applies a custom trigger height when provided', () => {
      const fixture = TestBed.createComponent(DropdownFilterComponent);
      fixture.componentRef.setInput('options', OPTIONS);
      fixture.componentRef.setInput('triggerHeight', 'h-10');
      fixture.detectChanges();
      const container = fixture.nativeElement.querySelector('.dropdown-button') as HTMLElement;
      expect(container.classList.contains('h-10')).toBe(true);
      expect(container.classList.contains('h-11')).toBe(false);
    });
  });

  describe('clearable', () => {
    it('does not render a clear button when clearable is false (default)', () => {
      const fixture = create('client');
      const clearBtn = fixture.nativeElement.querySelector('button[title="Clear selection"]');
      expect(clearBtn).toBeNull();
    });

    it('does not render a clear button when clearable is true but nothing is selected', () => {
      const fixture = TestBed.createComponent(DropdownFilterComponent);
      fixture.componentRef.setInput('options', OPTIONS);
      fixture.componentRef.setInput('clearable', true);
      fixture.detectChanges();
      const clearBtn = fixture.nativeElement.querySelector('button[title="Clear selection"]');
      expect(clearBtn).toBeNull();
    });

    it('renders a clear button when clearable is true and a value is selected', () => {
      const fixture = TestBed.createComponent(DropdownFilterComponent);
      fixture.componentRef.setInput('options', OPTIONS);
      fixture.componentRef.setInput('clearable', true);
      fixture.componentRef.setInput('selectedValue', 'client');
      fixture.detectChanges();
      const clearBtn = fixture.nativeElement.querySelector('button[title="Clear selection"]');
      expect(clearBtn).not.toBeNull();
    });

    it('clearSelection() resets selectedValue and closes the dropdown', () => {
      const fixture = create('client');
      fixture.componentInstance['dropdownOpen'].set(true);
      const event = new MouseEvent('click');
      fixture.componentInstance['clearSelection'](event);
      expect(fixture.componentInstance.selectedValue()).toBe('');
      expect(fixture.componentInstance['dropdownOpen']()).toBe(false);
    });

    it('clicking the clear button via DOM clears the selection without opening the dropdown', () => {
      const fixture = TestBed.createComponent(DropdownFilterComponent);
      fixture.componentRef.setInput('options', OPTIONS);
      fixture.componentRef.setInput('clearable', true);
      fixture.componentRef.setInput('selectedValue', 'client');
      fixture.detectChanges();
      const clearBtn = fixture.nativeElement.querySelector(
        'button[title="Clear selection"]',
      ) as HTMLButtonElement;
      clearBtn.click();
      fixture.detectChanges();
      expect(fixture.componentInstance.selectedValue()).toBe('');
      expect(fixture.componentInstance['dropdownOpen']()).toBe(false);
    });
  });

  describe('empty options', () => {
    it('renders a "No options" row when the options list is empty', () => {
      const fixture = TestBed.createComponent(DropdownFilterComponent);
      fixture.componentRef.setInput('options', []);
      fixture.detectChanges();
      fixture.componentInstance['dropdownOpen'].set(true);
      fixture.detectChanges();
      const emptyRow = fixture.nativeElement.querySelector('li:not([role="option"])');
      expect(emptyRow?.textContent?.trim()).toBe('No options');
    });
  });

  describe('onDocumentClick()', () => {
    it('closes the dropdown when clicking outside the component', () => {
      const fixture = create();
      fixture.componentInstance['dropdownOpen'].set(true);

      const outside = document.createElement('div');
      document.body.appendChild(outside);
      fixture.componentInstance['onDocumentClick'](outside);
      expect(fixture.componentInstance['dropdownOpen']()).toBe(false);
      outside.remove();
    });

    it('keeps the dropdown open when clicking inside the component', () => {
      const fixture = create();
      fixture.componentInstance['dropdownOpen'].set(true);

      const inside = fixture.nativeElement as HTMLElement;
      fixture.componentInstance['onDocumentClick'](inside);
      expect(fixture.componentInstance['dropdownOpen']()).toBe(true);
    });

    it('keeps dropdown open when target is null', () => {
      const fixture = create();
      fixture.componentInstance['dropdownOpen'].set(true);
      fixture.componentInstance['onDocumentClick'](null);
      expect(fixture.componentInstance['dropdownOpen']()).toBe(true);
    });

    it('closes dropdown via DOM event dispatch (covers host binding handler)', () => {
      const fixture = create();
      fixture.componentInstance['dropdownOpen'].set(true);
      const outside = document.createElement('div');
      document.body.appendChild(outside);
      outside.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      fixture.detectChanges();
      expect(fixture.componentInstance['dropdownOpen']()).toBe(false);
      outside.remove();
    });

    it('clicking an option via DOM selects it and closes the dropdown', () => {
      const fixture = create();
      fixture.componentInstance['dropdownOpen'].set(true);
      fixture.detectChanges();
      const optRow = fixture.nativeElement.querySelector('[role="option"]') as HTMLElement;
      optRow.click();
      fixture.detectChanges();
      expect(fixture.componentInstance.selectedValue()).toBe('client');
      expect(fixture.componentInstance['dropdownOpen']()).toBe(false);
    });
  });
});
