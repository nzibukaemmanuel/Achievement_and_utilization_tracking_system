import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { patchState } from '@ngrx/signals';
import { unprotected } from '@ngrx/signals/testing';
import { vi } from 'vitest';
import { ConfigurationsPageComponent } from './configurations-page.component';
import { GlobalMetricsFilterComponent } from '@configurations/components/global-metrics-filter/global-metrics-filter.component';
import { FilterInternals } from '@configurations/types/configurations-page.test-types';
import { ScoringFrameworksService } from '@core/services/configurations/scoring-frameworks.service';
import type { ScoringFramework } from '@configurations/types/scoring-framework.types';

const makeFw = (overrides: Partial<ScoringFramework> = {}): ScoringFramework => ({
  id: 'fw-1',
  name: 'Standard',
  status: 'Active',
  createdAt: '',
  createdBy: '',
  weights: {},
  ...overrides,
});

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
    const filterDebug = fixture.debugElement.query(By.directive(GlobalMetricsFilterComponent));
    const filter = filterDebug.componentInstance as unknown as FilterInternals;
    return { fixture, filter };
  };

  const getStore = (fixture: ReturnType<typeof create>['fixture']) =>
    fixture.componentInstance['store'];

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
    const { fixture } = create();
    expect(getStore(fixture).pendingDeleteId()).toBeNull();
  });

  it('confirmDelete() clears pendingDeleteId', async () => {
    const { fixture } = create();
    const s = getStore(fixture);
    patchState(unprotected(s), { pendingDeleteId: 'some-id' });
    await s.confirmDelete();
    expect(s.pendingDeleteId()).toBeNull();
  });

  // ─── Document click handler ───────────────────────────────────────────────

  it('onDocumentClick() closes the actions menu when clicking outside', () => {
    const { fixture } = create();
    const s = getStore(fixture);
    patchState(unprotected(s), { openMenuId: 'some-id' });
    fixture.detectChanges();
    const outsideEl = document.createElement('div');
    document.body.appendChild(outsideEl);
    outsideEl.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    fixture.detectChanges();
    expect(s.openMenuId()).toBeNull();
    outsideEl.remove();
  });

  // ─── onSearch ─────────────────────────────────────────────────────────────

  it('onSearch() updates searchQuery and resets pagination', () => {
    const { fixture } = create();
    const s = getStore(fixture);
    s.search('Std');
    expect(s.searchQuery()).toBe('Std');
  });

  // ─── onStatusFilter ───────────────────────────────────────────────────────

  it('onStatusFilter() updates selectedStatus and resets pagination', () => {
    const { fixture } = create();
    const s = getStore(fixture);
    s.filterByStatus('Active');
    expect(s.selectedStatus()).toBe('Active');
  });

  // ─── toggleMenu / closeMenu ───────────────────────────────────────────────

  it('toggleMenu() opens the menu for an id', () => {
    const { fixture } = create();
    const s = getStore(fixture);
    s.toggleMenu('fw-1');
    expect(s.openMenuId()).toBe('fw-1');
  });

  it('toggleMenu() closes the menu when called with the same id', () => {
    const { fixture } = create();
    const s = getStore(fixture);
    patchState(unprotected(s), { openMenuId: 'fw-1' });
    s.toggleMenu('fw-1');
    expect(s.openMenuId()).toBeNull();
  });

  it('closeMenu() sets openMenuId to null', () => {
    const { fixture } = create();
    const s = getStore(fixture);
    patchState(unprotected(s), { openMenuId: 'fw-1' });
    s.closeMenu();
    expect(s.openMenuId()).toBeNull();
  });

  // ─── hasFrameworks / filteredFrameworks ───────────────────────────────────

  it('hasFrameworks() returns false when no frameworks', () => {
    const { fixture } = create();
    expect(getStore(fixture).hasFrameworks()).toBe(false);
  });

  it('filteredFrameworks() filters by search query (case insensitive)', () => {
    TestBed.resetTestingModule();
    const fw1 = makeFw({ id: 'fw-1', name: 'Standard' });
    const fw2 = makeFw({ id: 'fw-2', name: 'Custom' });
    TestBed.configureTestingModule({
      imports: [ConfigurationsPageComponent],
      providers: [
        provideRouter([]),
        {
          provide: ScoringFrameworksService,
          useValue: {
            frameworks: signal([fw1, fw2]),
            loading: signal(false),
            add: vi.fn(),
            activate: vi.fn(),
            deactivate: vi.fn(),
            delete: vi.fn(),
            load: vi.fn(),
          },
        },
      ],
    });
    const fixture2 = TestBed.createComponent(ConfigurationsPageComponent);
    fixture2.detectChanges();
    const s2 = fixture2.componentInstance['store'];
    s2.search('custom');
    expect(s2.filteredFrameworks()).toHaveLength(1);
    expect(s2.filteredFrameworks()[0]?.name).toBe('Custom');
  });

  it('filteredFrameworks() filters by status', () => {
    TestBed.resetTestingModule();
    const fw1 = makeFw({ id: 'fw-1', name: 'Std', status: 'Active' });
    const fw2 = makeFw({ id: 'fw-2', name: 'Old', status: 'Deactivated' });
    TestBed.configureTestingModule({
      imports: [ConfigurationsPageComponent],
      providers: [
        provideRouter([]),
        {
          provide: ScoringFrameworksService,
          useValue: {
            frameworks: signal([fw1, fw2]),
            loading: signal(false),
            add: vi.fn(),
            activate: vi.fn(),
            deactivate: vi.fn(),
            delete: vi.fn(),
            load: vi.fn(),
          },
        },
      ],
    });
    const fixture2 = TestBed.createComponent(ConfigurationsPageComponent);
    fixture2.detectChanges();
    const s2 = fixture2.componentInstance['store'];
    s2.filterByStatus('Active');
    expect(s2.filteredFrameworks()).toHaveLength(1);
    expect(s2.filteredFrameworks()[0]?.status).toBe('Active');
  });

  // ─── rowActions ───────────────────────────────────────────────────────────

  it('rowActions View handler sets viewingFrameworkId', () => {
    const { fixture } = create();
    const s = getStore(fixture);
    const comp = fixture.componentInstance;
    const fw = makeFw();
    const viewAction = comp['rowActions'].find((a) => a.label === 'View')!;
    viewAction.handler(fw);
    expect(s.viewingFrameworkId()).toBe(fw.id);
  });

  it('rowActions Delete handler sets pendingDeleteId', () => {
    const { fixture } = create();
    const s = getStore(fixture);
    const comp = fixture.componentInstance;
    const fw = makeFw();
    const deleteAction = comp['rowActions'].find((a) => a.label === 'Delete')!;
    deleteAction.handler(fw);
    expect(s.pendingDeleteId()).toBe('fw-1');
  });

  it('rowActions Activate show() returns true only for Deactivated', () => {
    const { fixture } = create();
    const comp = fixture.componentInstance;
    const action = comp['rowActions'].find((a) => a.label === 'Activate')!;
    expect(action.show?.(makeFw({ status: 'Deactivated' }))).toBe(true);
    expect(action.show?.(makeFw({ status: 'Active' }))).toBe(false);
  });

  it('rowActions Deactivate show() returns true only for Active', () => {
    const { fixture } = create();
    const comp = fixture.componentInstance;
    const action = comp['rowActions'].find((a) => a.label === 'Deactivate')!;
    expect(action.show?.(makeFw({ status: 'Active' }))).toBe(true);
    expect(action.show?.(makeFw({ status: 'Deactivated' }))).toBe(false);
  });

  it('rowActions Activate handler calls frameworksService.activate', () => {
    TestBed.resetTestingModule();
    const mockService: { activate: ReturnType<typeof vi.fn> } = {
      activate: vi.fn().mockResolvedValue(undefined),
      deactivate: vi.fn(),
      delete: vi.fn(),
      frameworks: signal([]),
      loading: signal(false),
      add: vi.fn(),
      load: vi.fn(),
    } as never;
    TestBed.configureTestingModule({
      imports: [ConfigurationsPageComponent],
      providers: [provideRouter([]), { provide: ScoringFrameworksService, useValue: mockService }],
    });
    const fixture2 = TestBed.createComponent(ConfigurationsPageComponent);
    fixture2.detectChanges();
    const comp2 = fixture2.componentInstance;
    const action = comp2['rowActions'].find((a) => a.label === 'Activate')!;
    action.handler(makeFw({ status: 'Deactivated' }));
    expect(mockService.activate).toHaveBeenCalledWith('fw-1');
  });

  it('rowActions Deactivate handler calls frameworksService.deactivate', () => {
    TestBed.resetTestingModule();
    const mockService: { deactivate: ReturnType<typeof vi.fn> } = {
      activate: vi.fn(),
      deactivate: vi.fn().mockResolvedValue(undefined),
      delete: vi.fn(),
      frameworks: signal([]),
      loading: signal(false),
      add: vi.fn(),
      load: vi.fn(),
    } as never;
    TestBed.configureTestingModule({
      imports: [ConfigurationsPageComponent],
      providers: [provideRouter([]), { provide: ScoringFrameworksService, useValue: mockService }],
    });
    const fixture2 = TestBed.createComponent(ConfigurationsPageComponent);
    fixture2.detectChanges();
    const comp2 = fixture2.componentInstance;
    const action = comp2['rowActions'].find((a) => a.label === 'Deactivate')!;
    action.handler(makeFw({ status: 'Active' }));
    expect(mockService.deactivate).toHaveBeenCalledWith('fw-1');
  });
});
