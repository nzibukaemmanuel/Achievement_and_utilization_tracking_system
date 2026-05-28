import { TestBed } from '@angular/core/testing';
import { ResourceFilterComponent } from './resource-filter.component';

type FilterInternals = {
  dropdownOpen: { (): boolean; set(v: boolean): void };
  selectedValue: { (): string; set(v: string): void };
  selectedLabel: () => string;
  toggleDropdown(): void;
  selectOption(value: string): void;
};

describe('ResourceFilterComponent', () => {
  const statusOptions = [
    { value: '', label: 'All' },
    { value: 'Active', label: 'Active' },
    { value: 'Inactive', label: 'Inactive' },
  ];

  const create = () => {
    const fixture = TestBed.createComponent(ResourceFilterComponent);
    fixture.componentRef.setInput('options', statusOptions);
    fixture.componentRef.setInput('placeholder', 'Filter by Status');
    fixture.detectChanges();
    const component = fixture.componentInstance as unknown as FilterInternals;
    return { fixture, component };
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ResourceFilterComponent],
    });
  });

  it('creates the component', () => {
    const { fixture } = create();
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('dropdown is closed by default', () => {
    const { component } = create();
    expect(component.dropdownOpen()).toBe(false);
  });

  it('toggleDropdown() opens the dropdown', () => {
    const { component } = create();
    component.toggleDropdown();
    expect(component.dropdownOpen()).toBe(true);
  });

  it('toggleDropdown() closes an open dropdown', () => {
    const { component } = create();
    component.dropdownOpen.set(true);
    component.toggleDropdown();
    expect(component.dropdownOpen()).toBe(false);
  });

  it('selectOption() sets selectedValue and closes dropdown', () => {
    const { component } = create();
    component.dropdownOpen.set(true);
    component.selectOption('Active');
    expect(component.selectedValue()).toBe('Active');
    expect(component.dropdownOpen()).toBe(false);
  });

  it('selectedLabel() returns the matching label for the selected value', () => {
    const { component } = create();
    component.selectOption('Inactive');
    expect(component.selectedLabel()).toBe('Inactive');
  });

  it('selectedLabel() returns the "All" label when no value is selected', () => {
    const { component } = create();
    expect(component.selectedLabel()).toBe('All');
  });

  it('renders all options when dropdown is open', () => {
    const { fixture, component } = create();
    component.dropdownOpen.set(true);
    fixture.detectChanges();
    const options = fixture.nativeElement.querySelectorAll(
      'div.absolute button',
    ) as NodeListOf<HTMLButtonElement>;
    expect(options.length).toBe(3);
    expect(options[0]?.textContent?.trim()).toBe('All');
    expect(options[1]?.textContent?.trim()).toBe('Active');
    expect(options[2]?.textContent?.trim()).toBe('Inactive');
  });

  it('onDocumentClick() closes the dropdown when clicking outside [data-dropdown]', () => {
    const { fixture, component } = create();
    component.dropdownOpen.set(true);
    const outside = document.createElement('div');
    document.body.appendChild(outside);
    outside.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    fixture.detectChanges();
    expect(component.dropdownOpen()).toBe(false);
    document.body.removeChild(outside);
  });

  it('onDocumentClick() keeps the dropdown open when clicking inside [data-dropdown="resource-filter"]', () => {
    const { fixture, component } = create();
    component.dropdownOpen.set(true);
    const inside = document.createElement('div');
    inside.setAttribute('data-dropdown', 'resource-filter');
    document.body.appendChild(inside);
    const child = document.createElement('span');
    inside.appendChild(child);
    child.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    fixture.detectChanges();
    expect(component.dropdownOpen()).toBe(true);
    document.body.removeChild(inside);
  });

  it('clicking the toggle button via DOM opens the dropdown', () => {
    const { fixture, component } = create();
    const btn = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    if (btn) {
      btn.click();
      fixture.detectChanges();
    }
    expect(component.dropdownOpen()).toBe(true);
  });

  it('clicking an option button via DOM selects and closes it', () => {
    const { fixture, component } = create();
    component.dropdownOpen.set(true);
    fixture.detectChanges();
    const optBtn = fixture.nativeElement.querySelector('div.absolute button') as HTMLButtonElement;
    if (optBtn) {
      optBtn.click();
      fixture.detectChanges();
    }
    expect(component.dropdownOpen()).toBe(false);
  });
});
