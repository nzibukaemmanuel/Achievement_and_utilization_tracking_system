import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { ConfigurationsPageComponent } from './configurations-page.component';
import { DropdownFilterComponent } from '@shared/components/dropdown-filter/dropdown-filter.component';

type PageInternals = {
  showDeleteModal: { (): boolean; set(v: boolean): void };
  onDeleteConfirmed(): void;
  onDeleteCancelled(): void;
};

type DropdownInternals = {
  dropdownOpen: { (): boolean; set(v: boolean): void; update(fn: (v: boolean) => boolean): void };
  selectedValue: { (): string; set(v: string): void };
  selectedLabel: () => string;
  toggleDropdown(): void;
  selectOption(value: string): void;
  onDocumentClick(target: EventTarget | null): void;
};

describe('ConfigurationsPageComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ConfigurationsPageComponent],
      providers: [provideRouter([])],
    });
  });

  const create = () => {
    const fixture = TestBed.createComponent(ConfigurationsPageComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance as unknown as PageInternals;
    const dropdownDebug = fixture.debugElement.query(By.directive(DropdownFilterComponent));
    const dropdown = dropdownDebug.componentInstance as unknown as DropdownInternals;
    return { fixture, component, dropdown };
  };

  // ─── Rendering ────────────────────────────────────────────────────────────

  it('renders the page heading "Configurations"', () => {
    const { fixture } = create();
    const heading = fixture.nativeElement.querySelector('h1') as HTMLHeadingElement;
    expect(heading.textContent?.trim()).toBe('Configurations');
  });

  it('exposes an accessible label for the search input', () => {
    const { fixture } = create();
    const input = fixture.nativeElement.querySelector('#search-configurations') as HTMLInputElement;
    const label = fixture.nativeElement.querySelector(
      'label[for="search-configurations"]',
    ) as HTMLLabelElement;
    expect(input.placeholder).toBe('Search by framework name');
    expect(label.textContent?.trim()).toBe('Search by framework name');
  });

  it('renders three options on the filter dropdown', () => {
    const { fixture, dropdown } = create();

    dropdown.dropdownOpen.set(true);
    fixture.detectChanges();

    const menuItems = fixture.nativeElement.querySelectorAll(
      '[role="menuitem"]',
    ) as NodeListOf<HTMLButtonElement>;
    expect(menuItems.length).toBe(3);
    expect(menuItems[0]?.textContent?.trim()).toBe('Filter by Date');
    expect(menuItems[1]?.textContent?.trim()).toBe('Newest');
    expect(menuItems[2]?.textContent?.trim()).toBe('Oldest');
  });

  // ─── Dropdown ─────────────────────────────────────────────────────────────

  it('dropdown is closed by default', () => {
    const { dropdown } = create();
    expect(dropdown.dropdownOpen()).toBe(false);
  });

  it('toggleDropdown() opens the dropdown', () => {
    const { dropdown } = create();
    dropdown.toggleDropdown();
    expect(dropdown.dropdownOpen()).toBe(true);
  });

  it('toggleDropdown() closes an open dropdown', () => {
    const { dropdown } = create();
    dropdown.dropdownOpen.set(true);
    dropdown.toggleDropdown();
    expect(dropdown.dropdownOpen()).toBe(false);
  });

  it('selectOption() sets selectedValue and closes the dropdown', () => {
    const { dropdown } = create();
    dropdown.dropdownOpen.set(true);
    dropdown.selectOption('newest');
    expect(dropdown.selectedValue()).toBe('newest');
    expect(dropdown.dropdownOpen()).toBe(false);
  });

  it('selectedLabel() returns the label for the selected value', () => {
    const { dropdown } = create();
    dropdown.selectOption('oldest');
    expect(dropdown.selectedLabel()).toBe('Oldest');
  });

  it('selectedLabel() returns "Filter by Status" when nothing is selected', () => {
    const { dropdown } = create();
    expect(dropdown.selectedLabel()).toBe('Filter by Date');
  });

  // ─── Delete modal ─────────────────────────────────────────────────────────

  it('delete modal is hidden by default', () => {
    const { component } = create();
    expect(component.showDeleteModal()).toBe(false);
  });

  it('onDeleteCancelled() hides the delete modal', () => {
    const { component } = create();
    component.showDeleteModal.set(true);
    component.onDeleteCancelled();
    expect(component.showDeleteModal()).toBe(false);
  });

  it('onDeleteConfirmed() hides the modal', () => {
    const { component } = create();
    component.showDeleteModal.set(true);
    component.onDeleteConfirmed();
    expect(component.showDeleteModal()).toBe(false);
  });

  // ─── Document click handler ───────────────────────────────────────────────

  it('onDocumentClick() closes the dropdown when clicking outside the filter container', () => {
    const { dropdown } = create();
    dropdown.dropdownOpen.set(true);
    const outsideEl = document.createElement('div');
    document.body.appendChild(outsideEl);
    dropdown.onDocumentClick(outsideEl);
    expect(dropdown.dropdownOpen()).toBe(false);
    outsideEl.remove();
  });
});
