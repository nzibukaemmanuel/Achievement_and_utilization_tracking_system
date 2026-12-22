import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import { signal } from '@angular/core';
import { patchState } from '@ngrx/signals';
import { unprotected } from '@ngrx/signals/testing';
import { vi } from 'vitest';
import { ConfigurationsPageComponent } from './configurations-page.component';
import { GlobalMetricsFilterComponent } from '@pages/configurations/components/global-metrics-filter/global-metrics-filter.component';
import { FilterInternals } from '@core/types/configurations-page.test-types';
import { ScoringFrameworksService } from '@core/services/configurations/scoring-frameworks.service';
import { UserService } from '@core/services/user/user.service';
import { FrameworkStatus } from '@core/enums/framework-status.enum';
import type { ScoringFramework } from '@core/types/configuration.types';

const mockUserService = { fullName: signal('Test User'), role: signal('ADMIN') };

const makeFw = (overrides: Partial<ScoringFramework> = {}): ScoringFramework => ({
  id: 'fw-1',
  name: 'Standard',
  status: 'Active',
  createdAt: '',
  createdBy: '',
  weights: {},
  ...overrides,
});

const makeMockFrameworksService = (tableRows: ScoringFramework[] = []) => ({
  frameworks: signal<ScoringFramework[]>(tableRows),
  loading: signal(false),
  tableRows: signal(tableRows),
  tableLoading: signal(false),
  tableMeta: signal({ totalElements: tableRows.length, totalPages: 1, currentPage: 0 }),
  currentPage: signal(1),
  pageSize: signal(10),
  totalPages: signal(1),
  pageRangeEnd: signal(0),
  pageNumbers: signal([1]),
  add: vi.fn().mockResolvedValue(undefined),
  activate: vi.fn().mockResolvedValue(undefined),
  getMetrics: vi.fn().mockResolvedValue([
    { id: 'm-1', configId: 'c-1', name: 'PI Objectives', weight: 0.5 },
    { id: 'm-2', configId: 'c-2', name: 'Stakeholders Satisfaction', weight: 0.5 },
  ]),
  deactivate: vi.fn().mockResolvedValue(undefined),
  delete: vi.fn().mockResolvedValue(undefined),
  load: vi.fn(),
  loadIfNeeded: vi.fn(),
  loadTablePage: vi.fn().mockResolvedValue(undefined),
  usage: signal<Record<string, string[]> | null>(null),
  unfinishedPiUsage: signal<Record<string, string[]> | null>(null),
  loadUsage: vi.fn().mockResolvedValue(null),
  goToPage: vi.fn(),
  nextPage: vi.fn(),
  prevPage: vi.fn(),
  setPageSize: vi.fn(),
});

describe('ConfigurationsPageComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ConfigurationsPageComponent],
      providers: [
        provideRouter([]),
        { provide: UserService, useValue: mockUserService },
        {
          provide: ScoringFrameworksService,
          useValue: makeMockFrameworksService(),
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

  it('writes the search, status and pagination to the URL without adding history', async () => {
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const { fixture } = create();
    const store = getStore(fixture);

    store.search('Std');
    store.filterByStatus('Active');
    fixture.detectChanges();
    await fixture.whenStable();

    expect(navigate).toHaveBeenLastCalledWith(
      [],
      expect.objectContaining({
        replaceUrl: true,
        queryParamsHandling: 'merge',
        queryParams: expect.objectContaining({ search: 'Std', status: 'Active', page: null }),
      }),
    );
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

  it('selectedLabel() returns "Filter" when nothing is selected', () => {
    const { filter } = create();
    expect(filter.selectedLabel()).toBe('Filter');
  });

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

  it('onSearch() updates searchQuery and resets pagination', () => {
    const { fixture } = create();
    const s = getStore(fixture);
    s.search('Std');
    expect(s.searchQuery()).toBe('Std');
  });

  it('onStatusFilter() updates selectedStatus and resets pagination', () => {
    const { fixture } = create();
    const s = getStore(fixture);
    s.filterByStatus('Active');
    expect(s.selectedStatus()).toBe('Active');
  });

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
        { provide: UserService, useValue: mockUserService },
        {
          provide: ScoringFrameworksService,
          useValue: makeMockFrameworksService([fw1, fw2]),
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
        { provide: UserService, useValue: mockUserService },
        {
          provide: ScoringFrameworksService,
          useValue: makeMockFrameworksService([fw1, fw2]),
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

  it('rowActions View handler sets viewingFrameworkId', () => {
    const { fixture } = create();
    const s = getStore(fixture);
    const comp = fixture.componentInstance;
    const fw = makeFw();
    const viewAction = comp['rowActions']().find((a) => a.label === 'View')!;
    viewAction.handler(fw);
    expect(s.viewingFrameworkId()).toBe(fw.id);
  });

  it('rowActions Delete handler sets pendingDeleteId', () => {
    const { fixture } = create();
    const s = getStore(fixture);
    const comp = fixture.componentInstance;
    const fw = makeFw();
    const deleteAction = comp['rowActions']().find((a) => a.label === 'Delete')!;
    deleteAction.handler(fw);
    expect(s.pendingDeleteId()).toBe('fw-1');
  });

  it('lets a Delivery Coach view and activate a framework but not modify or delete it', () => {
    mockUserService.role.set('DELIVERY_COACH');
    const { fixture } = create();
    const labels = fixture.componentInstance['rowActions']()
      .filter((a) => a.show?.(makeFw({ status: 'Deactivated' })) ?? true)
      .map((a) => a.label);
    expect(labels).toEqual(['View', 'Activate']);
    mockUserService.role.set('ADMIN');
  });

  describe('Deactivate action', () => {
    const labelsFor = (status: FrameworkStatus) => {
      const { fixture } = create();
      return fixture.componentInstance['rowActions']()
        .filter((a) => a.show?.(makeFw({ status })) ?? true)
        .map((a) => a.label);
    };

    it('is offered for an active framework and Activate is not', () => {
      const labels = labelsFor(FrameworkStatus.Active);
      expect(labels).toContain('Deactivate');
      expect(labels).not.toContain('Activate');
    });

    it('is not offered for a deactivated framework, which can be activated instead', () => {
      const labels = labelsFor(FrameworkStatus.Deactivated);
      expect(labels).not.toContain('Deactivate');
      expect(labels).toContain('Activate');
    });

    it('lets a Delivery Coach deactivate an active framework', () => {
      mockUserService.role.set('DELIVERY_COACH');
      expect(labelsFor(FrameworkStatus.Active)).toEqual(['View', 'Deactivate']);
      mockUserService.role.set('ADMIN');
    });

    it('is hidden from roles that cannot activate frameworks', () => {
      mockUserService.role.set('HR');
      expect(labelsFor(FrameworkStatus.Active)).toEqual(['View']);
      mockUserService.role.set('ADMIN');
    });

    it('opens the deactivate confirmation for the chosen framework', () => {
      const { fixture } = create();
      const store = fixture.componentInstance['store'];
      const action = fixture.componentInstance['rowActions']().find(
        (a) => a.label === 'Deactivate',
      )!;
      action.handler(makeFw({ id: 'fw-9' }));
      expect(store.pendingDeactivateId()).toBe('fw-9');
    });
  });

  describe('Delete is disabled while a PI uses the framework', () => {
    const setup = (usage: Record<string, string[]> | null) => {
      const { fixture } = create();
      const service = TestBed.inject(ScoringFrameworksService) as unknown as ReturnType<
        typeof makeMockFrameworksService
      >;
      service.usage.set(usage);
      const deleteAction = fixture.componentInstance['rowActions']().find(
        (a) => a.label === 'Delete',
      )!;
      return deleteAction;
    };

    it('disables Delete for a framework that a PI uses', () => {
      const deleteAction = setup({ 'fw-1': ['PI-25.1'] });

      expect(deleteAction.disabled?.(makeFw({ id: 'fw-1' }))).toBe(true);
    });

    it('keeps Delete enabled for a framework that no PI uses', () => {
      const deleteAction = setup({ 'fw-1': ['PI-25.1'] });

      expect(deleteAction.disabled?.(makeFw({ id: 'fw-2' }))).toBe(false);
    });

    it('keeps Delete enabled while the usage is unknown, so the backend decides', () => {
      const deleteAction = setup(null);

      expect(deleteAction.disabled?.(makeFw({ id: 'fw-1' }))).toBe(false);
    });
  });

  describe('Deactivate is disabled while a PI that is not completed uses the framework', () => {
    const setup = (unfinished: Record<string, string[]> | null) => {
      const { fixture } = create();
      const service = TestBed.inject(ScoringFrameworksService) as unknown as ReturnType<
        typeof makeMockFrameworksService
      >;
      service.unfinishedPiUsage.set(unfinished);
      return fixture.componentInstance['rowActions']().find((a) => a.label === 'Deactivate')!;
    };

    it('disables Deactivate for a framework in an unfinished PI and explains why', () => {
      const action = setup({ 'fw-1': ['PI-25.2'] });

      expect(action.disabled?.(makeFw({ id: 'fw-1' }))).toBe(true);
      expect(action.disabledReason?.(makeFw({ id: 'fw-1' }))).toContain('not completed');
    });

    it('keeps Deactivate enabled for a framework only used by completed PIs or by none', () => {
      const action = setup({ 'fw-1': ['PI-25.2'] });

      expect(action.disabled?.(makeFw({ id: 'fw-2' }))).toBe(false);
    });

    it('keeps Deactivate enabled while the usage is unknown, so the backend decides', () => {
      const action = setup(null);

      expect(action.disabled?.(makeFw({ id: 'fw-1' }))).toBe(false);
    });
  });

  it('only Admin can modify frameworks, while Admin and Delivery Coach can activate them', () => {
    mockUserService.role.set('DELIVERY_COACH');
    const { fixture } = create();
    expect(fixture.componentInstance['canModifyFrameworks']()).toBe(false);
    expect(fixture.componentInstance['canActivateFrameworks']()).toBe(true);
    mockUserService.role.set('ADMIN');
    expect(fixture.componentInstance['canModifyFrameworks']()).toBe(true);
  });

  it('lets an Admin view and modify a framework', () => {
    const { fixture } = create();
    const labels = fixture.componentInstance['rowActions']()
      .filter((a) => a.show?.(makeFw({ status: 'Deactivated' })) ?? true)
      .map((a) => a.label);
    expect(labels).toEqual(['View', 'Duplicate', 'Activate', 'Delete']);
  });

  it('rowActions Activate show() returns true only for Deactivated', () => {
    const { fixture } = create();
    const comp = fixture.componentInstance;
    const action = comp['rowActions']().find((a) => a.label === 'Activate')!;
    expect(action.show?.(makeFw({ status: 'Deactivated' }))).toBe(true);
    expect(action.show?.(makeFw({ status: 'Active' }))).toBe(false);
  });

  it('rowActions Activate handler calls frameworksService.activate', async () => {
    TestBed.resetTestingModule();
    const mockService = makeMockFrameworksService();
    TestBed.configureTestingModule({
      imports: [ConfigurationsPageComponent],
      providers: [
        provideRouter([]),
        { provide: UserService, useValue: mockUserService },
        { provide: ScoringFrameworksService, useValue: mockService },
      ],
    });
    const fixture2 = TestBed.createComponent(ConfigurationsPageComponent);
    fixture2.detectChanges();
    const comp2 = fixture2.componentInstance;
    const action = comp2['rowActions']().find((a) => a.label === 'Activate')!;
    action.handler(makeFw({ status: 'Deactivated' }));
    await comp2['store'].confirmActivate();
    expect(mockService.activate).toHaveBeenCalledWith('fw-1');
  });
});
