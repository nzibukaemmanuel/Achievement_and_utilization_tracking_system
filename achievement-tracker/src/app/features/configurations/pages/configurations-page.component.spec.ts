import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { vi } from 'vitest';
import { ConfigurationsPageComponent } from './configurations-page.component';
import { GlobalMetricsFilterComponent } from '@configurations/components/global-metrics-filter/global-metrics-filter.component';
import {
  FilterInternals,
  PageInternals,
} from '@configurations/types/configurations-page.test-types';
import { ScoringFrameworksService } from '@configurations/services/scoring-frameworks.service';

describe('ConfigurationsPageComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ConfigurationsPageComponent],
      providers: [
        provideRouter([]),
        {
          provide: ScoringFrameworksService,
          useValue: {
            frameworks: signal([]),
            loading: signal(false),
            add: vi.fn().mockResolvedValue(undefined),
            activate: vi.fn().mockResolvedValue(undefined),
            deactivate: vi.fn().mockResolvedValue(undefined),
            delete: vi.fn().mockResolvedValue(undefined),
            load: vi.fn(),
          },
        },
      ],
    });
  });

  const create = () => {
    const fixture = TestBed.createComponent(ConfigurationsPageComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance as unknown as PageInternals;
    const filterDebug = fixture.debugElement.query(By.directive(GlobalMetricsFilterComponent));
    const filter = filterDebug.componentInstance as unknown as FilterInternals;
    return { fixture, component, filter };
  };

  // ─── Rendering ────────────────────────────────────────────────────────────

  it('renders the page heading "Configuration"', () => {
    const { fixture } = create();
    const heading = fixture.nativeElement.querySelector('h1') as HTMLHeadingElement;
    expect(heading.textContent?.trim()).toBe('Configuration');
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
    const { fixture, filter } = create();

    filter.dropdownOpen.set(true);
    fixture.detectChanges();

    const menuItems = fixture.nativeElement.querySelectorAll(
      '[role="menuitem"]',
    ) as NodeListOf<HTMLButtonElement>;
    expect(menuItems.length).toBe(3);
    expect(menuItems[0]?.textContent?.trim()).toBe('All');
    expect(menuItems[1]?.textContent?.trim()).toBe('Active');
    expect(menuItems[2]?.textContent?.trim()).toBe('Deactivated');
  });

  // ─── Filter dropdown ──────────────────────────────────────────────────────

  it('filter dropdown is closed by default', () => {
    const { filter } = create();
    expect(filter.dropdownOpen()).toBe(false);
  });

  it('toggle() opens the filter dropdown', () => {
    const { filter } = create();
    filter.toggle();
    expect(filter.dropdownOpen()).toBe(true);
  });

  it('toggle() closes an open filter dropdown', () => {
    const { filter } = create();
    filter.dropdownOpen.set(true);
    filter.toggle();
    expect(filter.dropdownOpen()).toBe(false);
  });

  it('select() sets selectedValue and closes the dropdown', () => {
    const { filter } = create();
    filter.dropdownOpen.set(true);
    filter.select('Active');
    expect(filter.selectedValue()).toBe('Active');
    expect(filter.dropdownOpen()).toBe(false);
  });

  it('selectedLabel() returns the label for the selected value', () => {
    const { filter } = create();
    filter.select('Deactivated');
    expect(filter.selectedLabel()).toBe('Deactivated');
  });

  it('selectedLabel() returns "Filter by Status" when nothing is selected', () => {
    const { filter } = create();
    expect(filter.selectedLabel()).toBe('Filter by Status');
  });

  // ─── Delete flow ──────────────────────────────────────────────────────────

  it('pendingDeleteId is null by default', () => {
    const { component } = create();
    expect(component.pendingDeleteId()).toBeNull();
  });

  it('confirmDelete() clears pendingDeleteId', () => {
    const { component } = create();
    component.pendingDeleteId.set('some-id');
    component.confirmDelete();
    expect(component.pendingDeleteId()).toBeNull();
  });

  // ─── Document click handler ───────────────────────────────────────────────

  it('onDocumentClick() closes the actions menu when clicking outside', () => {
    const { fixture, component } = create();
    component.openMenuId.set('some-id');
    fixture.detectChanges();
    const outsideEl = document.createElement('div');
    document.body.appendChild(outsideEl);
    outsideEl.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    fixture.detectChanges();
    expect(component.openMenuId()).toBeNull();
    outsideEl.remove();
  });
});
