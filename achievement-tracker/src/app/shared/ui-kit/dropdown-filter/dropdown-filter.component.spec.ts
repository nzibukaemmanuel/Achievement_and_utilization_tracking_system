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

  const getSelect = (fixture: ReturnType<typeof create>): HTMLSelectElement =>
    fixture.nativeElement.querySelector('select');

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [DropdownFilterComponent] });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('rendering options', () => {
    it('renders an option per entry, plus a hidden placeholder option', () => {
      const fixture = create();
      const select = getSelect(fixture);
      const options = Array.from(select.options);
      expect(options.map((o) => o.value)).toEqual(['', 'client', 'internal']);
      expect(options[0].hidden).toBe(true);
      expect(options[0].disabled).toBe(true);
    });

    it('uses the placeholder as the label for the hidden option', () => {
      const fixture = TestBed.createComponent(DropdownFilterComponent);
      fixture.componentRef.setInput('options', OPTIONS);
      fixture.componentRef.setInput('placeholder', 'Project type');
      fixture.detectChanges();
      const select = getSelect(fixture);
      expect(select.options[0].textContent).toBe('Project type');
    });
  });

  describe('effectiveValue computed', () => {
    it('is empty when nothing is selected', () => {
      const fixture = create();
      expect(fixture.componentInstance['effectiveValue']()).toBe('');
    });

    it('matches the selected value when it is a known option', () => {
      const fixture = create('client');
      expect(fixture.componentInstance['effectiveValue']()).toBe('client');
      expect(getSelect(fixture).value).toBe('client');
    });

    it('falls back to empty when the selected value does not match any option', () => {
      const fixture = create('unknown');
      expect(fixture.componentInstance['effectiveValue']()).toBe('');
    });
  });

  describe('onSelectionChange()', () => {
    it('updates selectedValue when the native select changes', () => {
      const fixture = create();
      const select = getSelect(fixture);
      select.value = 'internal';
      select.dispatchEvent(new Event('change'));
      fixture.detectChanges();
      expect(fixture.componentInstance.selectedValue()).toBe('internal');
    });
  });

  describe('triggerHeight', () => {
    it('defaults the select to h-11', () => {
      const fixture = create();
      expect(getSelect(fixture).classList.contains('h-11')).toBe(true);
    });

    it('applies a custom trigger height when provided', () => {
      const fixture = TestBed.createComponent(DropdownFilterComponent);
      fixture.componentRef.setInput('options', OPTIONS);
      fixture.componentRef.setInput('triggerHeight', 'h-10');
      fixture.detectChanges();
      const select = getSelect(fixture);
      expect(select.classList.contains('h-10')).toBe(true);
      expect(select.classList.contains('h-11')).toBe(false);
    });
  });

  describe('hasError', () => {
    it('applies the error border class when hasError is true', () => {
      const fixture = TestBed.createComponent(DropdownFilterComponent);
      fixture.componentRef.setInput('options', OPTIONS);
      fixture.componentRef.setInput('hasError', true);
      fixture.detectChanges();
      const select = getSelect(fixture);
      expect(select.classList.contains('border-brandError')).toBe(true);
      expect(select.classList.contains('border-brandDarkBlue-100')).toBe(false);
    });
  });

  describe('pill', () => {
    it('applies rounded-full to the select and pill to the wrapper', () => {
      const fixture = TestBed.createComponent(DropdownFilterComponent);
      fixture.componentRef.setInput('options', OPTIONS);
      fixture.componentRef.setInput('pill', true);
      fixture.detectChanges();
      expect(getSelect(fixture).classList.contains('rounded-full')).toBe(true);
      const wrapper = fixture.nativeElement.querySelector('.relative') as HTMLElement;
      expect(wrapper.classList.contains('pill')).toBe(true);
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

    it('clearSelection() resets selectedValue', () => {
      const fixture = create('client');
      const event = new MouseEvent('click');
      fixture.componentInstance['clearSelection'](event);
      expect(fixture.componentInstance.selectedValue()).toBe('');
    });

    it('clicking the clear button via DOM clears the selection', () => {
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
    });
  });
});
