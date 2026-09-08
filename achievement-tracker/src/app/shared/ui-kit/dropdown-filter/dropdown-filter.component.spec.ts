import { TestBed } from '@angular/core/testing';
import { DropdownFilterComponent } from './dropdown-filter.component';

const OPTIONS = [
  { value: 'client', label: 'Client' },
  { value: 'internal', label: 'Internal' },
];

describe('DropdownFilterComponent', () => {
  const create = (selectedValue = '') => {
    const fixture = TestBed.createComponent(DropdownFilterComponent);
    fixture.componentRef.setInput('options', OPTIONS);
    fixture.componentRef.setInput('selectedValue', selectedValue);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [DropdownFilterComponent] });
  });

  afterEach(() => vi.clearAllMocks());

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

  describe('toggleDropdown()', () => {
    it('opens the dropdown when it was closed', () => {
      const fixture = create();
      expect(fixture.componentInstance['dropdownOpen']()).toBe(false);
      fixture.componentInstance['toggleDropdown']();
      expect(fixture.componentInstance['dropdownOpen']()).toBe(true);
    });

    it('closes the dropdown when it was open', () => {
      const fixture = create();
      fixture.componentInstance['dropdownOpen'].set(true);
      fixture.componentInstance['toggleDropdown']();
      expect(fixture.componentInstance['dropdownOpen']()).toBe(false);
    });
  });

  describe('closeDropdown()', () => {
    it('closes the dropdown', () => {
      const fixture = create();
      fixture.componentInstance['dropdownOpen'].set(true);
      fixture.componentInstance['closeDropdown']();
      expect(fixture.componentInstance['dropdownOpen']()).toBe(false);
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

  describe('openUpward', () => {
    it('opens the panel downward by default', () => {
      const fixture = create();
      fixture.componentInstance['dropdownOpen'].set(true);
      fixture.detectChanges();
      const panel = fixture.nativeElement.querySelector('[role="menu"]') as HTMLElement;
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
      const panel = fixture.nativeElement.querySelector('[role="menu"]') as HTMLElement;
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

    it('clicking the chevron toggle button opens the dropdown', () => {
      const fixture = create();
      const chevronBtn = fixture.nativeElement.querySelector(
        'button[aria-label="Toggle dropdown"]',
      ) as HTMLButtonElement;
      chevronBtn.click();
      fixture.detectChanges();
      expect(fixture.componentInstance['dropdownOpen']()).toBe(true);
    });

    it('clicking the toggle button via DOM opens the dropdown', () => {
      const fixture = create();
      const btn = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
      if (btn) {
        btn.click();
        fixture.detectChanges();
      }
      expect(fixture.componentInstance['dropdownOpen']()).toBe(true);
    });

    it('clicking the empty space between the label and the chevron opens the dropdown', () => {
      const fixture = create();
      const spacer = fixture.nativeElement.querySelector(
        '[aria-hidden="true"]',
      ) as HTMLElement | null;
      expect(spacer).not.toBeNull();
      spacer?.click();
      fixture.detectChanges();
      expect(fixture.componentInstance['dropdownOpen']()).toBe(true);
    });

    it('clicking an option button via DOM selects it', () => {
      const fixture = create();
      fixture.componentInstance['dropdownOpen'].set(true);
      fixture.detectChanges();
      const optBtn = fixture.nativeElement.querySelector(
        'button[role="menuitem"]',
      ) as HTMLButtonElement;
      if (optBtn) {
        optBtn.click();
        fixture.detectChanges();
      }
      expect(fixture.componentInstance['dropdownOpen']()).toBe(false);
    });
  });
});
