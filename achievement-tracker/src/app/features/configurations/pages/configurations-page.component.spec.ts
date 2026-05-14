import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ConfigurationsPageComponent } from './configurations-page.component';

type ComponentInternals = {
  dropdownOpen: { (): boolean; set(v: boolean): void; update(fn: (v: boolean) => boolean): void };
  selectedValue: { (): string; set(v: string): void };
  selectedLabel: () => string;
  showDeleteModal: { (): boolean; set(v: boolean): void };
  toggleDropdown(): void;
  selectOption(value: string): void;
  onDeleteConfirmed(): void;
  onDeleteCancelled(): void;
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
    const component = fixture.componentInstance as unknown as ComponentInternals;
    return { fixture, component };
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
    const { fixture, component } = create();

    component.dropdownOpen.set(true);
    fixture.detectChanges();

    const menuItems = fixture.nativeElement.querySelectorAll(
      '[role="menuitem"]',
    ) as NodeListOf<HTMLButtonElement>;
    expect(menuItems.length).toBe(3);
    expect(menuItems[0]?.textContent?.trim()).toBe('Filter by Status');
    expect(menuItems[1]?.textContent?.trim()).toBe('Active');
    expect(menuItems[2]?.textContent?.trim()).toBe('Inactive');
  });

  // ─── Dropdown ─────────────────────────────────────────────────────────────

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

  it('selectOption() sets selectedValue and closes the dropdown', () => {
    const { component } = create();
    component.dropdownOpen.set(true);
    component.selectOption('active');
    expect(component.selectedValue()).toBe('active');
    expect(component.dropdownOpen()).toBe(false);
  });

  it('selectedLabel() returns the label for the selected value', () => {
    const { component } = create();
    component.selectOption('inactive');
    expect(component.selectedLabel()).toBe('Inactive');
  });

  it('selectedLabel() returns "Filter by Status" when nothing is selected', () => {
    const { component } = create();
    expect(component.selectedLabel()).toBe('Filter by Status');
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
    const { component } = create();
    component.dropdownOpen.set(true);
    const outsideEl = document.createElement('div');
    document.body.appendChild(outsideEl);
    component.onDocumentClick(outsideEl);
    expect(component.dropdownOpen()).toBe(false);
    outsideEl.remove();
  });
});
