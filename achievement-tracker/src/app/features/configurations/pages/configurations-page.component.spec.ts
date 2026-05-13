import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { ConfigurationsPageComponent } from './configurations-page.component';
import { ToastService } from '@core/services/toast.service';

describe('ConfigurationsPageComponent', () => {
  let toastService: ToastService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ConfigurationsPageComponent],
      providers: [provideRouter([])],
    });
    toastService = TestBed.inject(ToastService);
  });

  const create = () => {
    const fixture = TestBed.createComponent(ConfigurationsPageComponent);
    fixture.detectChanges();
    return fixture;
  };

  // ─── Rendering ────────────────────────────────────────────────────────────

  it('renders the page heading "Configurations"', () => {
    const fixture = create();
    const heading = fixture.nativeElement.querySelector('h1') as HTMLHeadingElement;
    expect(heading.textContent?.trim()).toBe('Configurations');
  });

  it('exposes an accessible label for the search input', () => {
    const fixture = create();
    const input = fixture.nativeElement.querySelector('#search-configurations') as HTMLInputElement;
    const label = fixture.nativeElement.querySelector(
      'label[for="search-configurations"]',
    ) as HTMLLabelElement;
    expect(input.placeholder).toBe('Search by framework name');
    expect(label.textContent?.trim()).toBe('Search by framework name');
  });

  it('renders three options on the filter dropdown', () => {
    const fixture = create();
    const component = fixture.componentInstance as any;

    component.dropdownOpen.set(true);
    fixture.detectChanges();

    const menuItems = fixture.nativeElement.querySelectorAll('[role="menuitem"]') as NodeListOf<HTMLButtonElement>;
    expect(menuItems.length).toBe(3);
    expect(menuItems[0]?.textContent?.trim()).toBe('Filter by Status');
    expect(menuItems[1]?.textContent?.trim()).toBe('Active');
    expect(menuItems[2]?.textContent?.trim()).toBe('Inactive');
  });

  // ─── Dropdown ─────────────────────────────────────────────────────────────

  it('dropdown is closed by default', () => {
    const fixture = create();
    const component = fixture.componentInstance as any;
    expect(component.dropdownOpen()).toBe(false);
  });

  it('toggleDropdown() opens the dropdown', () => {
    const fixture = create();
    const component = fixture.componentInstance as any;
    component.toggleDropdown();
    expect(component.dropdownOpen()).toBe(true);
  });

  it('toggleDropdown() closes an open dropdown', () => {
    const fixture = create();
    const component = fixture.componentInstance as any;
    component.dropdownOpen.set(true);
    component.toggleDropdown();
    expect(component.dropdownOpen()).toBe(false);
  });

  it('selectOption() sets selectedValue and closes the dropdown', () => {
    const fixture = create();
    const component = fixture.componentInstance as any;
    component.dropdownOpen.set(true);
    component.selectOption('active');
    expect(component.selectedValue()).toBe('active');
    expect(component.dropdownOpen()).toBe(false);
  });

  it('selectedLabel() returns the label for the selected value', () => {
    const fixture = create();
    const component = fixture.componentInstance as any;
    component.selectOption('inactive');
    expect(component.selectedLabel()).toBe('Inactive');
  });

  it('selectedLabel() returns "Filter by Status" when nothing is selected', () => {
    const fixture = create();
    const component = fixture.componentInstance as any;
    expect(component.selectedLabel()).toBe('Filter by Status');
  });

  // ─── Delete modal ─────────────────────────────────────────────────────────

  it('delete modal is hidden by default', () => {
    const fixture = create();
    const component = fixture.componentInstance as any;
    expect(component.showDeleteModal()).toBe(false);
  });

  it('openDeleteModal() shows the delete modal', () => {
    const fixture = create();
    const component = fixture.componentInstance as any;
    component.openDeleteModal();
    expect(component.showDeleteModal()).toBe(true);
  });

  it('onDeleteCancelled() hides the delete modal', () => {
    const fixture = create();
    const component = fixture.componentInstance as any;
    component.showDeleteModal.set(true);
    component.onDeleteCancelled();
    expect(component.showDeleteModal()).toBe(false);
  });

  it('onDeleteConfirmed() hides the modal and shows a success toast', () => {
    const fixture = create();
    const component = fixture.componentInstance as any;
    const successSpy = vi.spyOn(toastService, 'success');
    component.showDeleteModal.set(true);
    component.onDeleteConfirmed();
    expect(component.showDeleteModal()).toBe(false);
    expect(successSpy).toHaveBeenCalledWith('Configuration deleted successfully');
  });

  // ─── Document click handler ───────────────────────────────────────────────

  it('onDocumentClick() closes the dropdown when clicking outside the filter container', () => {
    const fixture = create();
    const component = fixture.componentInstance as any;
    component.dropdownOpen.set(true);
    // Simulate a click outside the dropdown container
    const outsideEl = document.createElement('div');
    document.body.appendChild(outsideEl);
    component.onDocumentClick(outsideEl);
    expect(component.dropdownOpen()).toBe(false);
    document.body.removeChild(outsideEl);
  });
});
