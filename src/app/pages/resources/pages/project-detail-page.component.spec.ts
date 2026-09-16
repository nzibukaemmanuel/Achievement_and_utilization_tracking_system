import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { ProjectDetailPageComponent } from './project-detail-page.component';
import { ProjectDetailStore } from '@store/project-detail.store';
import { UserService } from '@core/services/user/user.service';
import type { Project, ProjectPiHistoryItem, Stakeholder } from '@core/types/project.types';

const makeProject = (overrides: Partial<Project> = {}): Project => ({
  id: 'p-1',
  name: 'Acme App',
  clientName: 'Acme Corp',
  type: 'Internal',
  bonusEligibility: 'Client',
  status: 'Active',
  ...overrides,
});

const makeStakeholder = (overrides: Partial<Stakeholder> = {}): Stakeholder => ({
  id: 's-1',
  name: 'Jane Client',
  email: 'jane@client.com',
  projectIds: [],
  ...overrides,
});

const STAKEHOLDERS = Array.from({ length: 5 }, (_, i) => makeStakeholder({ id: `s-${i}` }));

describe('ProjectDetailPageComponent', () => {
  let mockStore: {
    project: ReturnType<typeof signal<Project | undefined>>;
    loading: ReturnType<typeof signal<boolean>>;
    piHistory: ReturnType<typeof signal<ProjectPiHistoryItem[]>>;
    piHistoryLoading: ReturnType<typeof signal<boolean>>;
    employeesOnboardCount: ReturnType<typeof signal<number>>;
    stakeholders: ReturnType<typeof signal<Stakeholder[]>>;
    allStakeholders: ReturnType<typeof signal<Stakeholder[]>>;
    activeTab: ReturnType<typeof signal<'programIncrement' | 'stakeholders'>>;
    stakeholdersModalOpen: ReturnType<typeof signal<boolean>>;
    attachedStakeholderIds: ReturnType<typeof signal<Set<string>>>;
    currentPage: ReturnType<typeof signal<number>>;
    activeTablePaginatedItems: ReturnType<typeof signal<(ProjectPiHistoryItem | Stakeholder)[]>>;
    activeTableTotalItems: ReturnType<typeof signal<number>>;
    activeTableTotalPages: ReturnType<typeof signal<number>>;
    activeTablePageRangeEnd: ReturnType<typeof signal<number>>;
    activeTablePageNumbers: ReturnType<typeof signal<(number | '...')[]>>;
    showPagination: ReturnType<typeof signal<boolean>>;
    load: ReturnType<typeof vi.fn>;
    setActiveTab: ReturnType<typeof vi.fn>;
    openStakeholdersModal: ReturnType<typeof vi.fn>;
    closeStakeholdersModal: ReturnType<typeof vi.fn>;
    applyStakeholders: ReturnType<typeof vi.fn>;
    goToPage: ReturnType<typeof vi.fn>;
    nextPage: ReturnType<typeof vi.fn>;
    prevPage: ReturnType<typeof vi.fn>;
  };

  const mockRoute = {
    snapshot: { paramMap: convertToParamMap({ id: 'p-1' }) },
  };
  let mockUserSvc: { role: ReturnType<typeof signal<string>> };

  beforeEach(() => {
    mockStore = {
      project: signal(makeProject()),
      loading: signal(false),
      piHistory: signal([]),
      piHistoryLoading: signal(false),
      employeesOnboardCount: signal(3),
      stakeholders: signal(STAKEHOLDERS),
      allStakeholders: signal(STAKEHOLDERS),
      activeTab: signal('programIncrement'),
      stakeholdersModalOpen: signal(false),
      attachedStakeholderIds: signal(new Set(STAKEHOLDERS.map((s) => s.id))),
      currentPage: signal(1),
      activeTablePaginatedItems: signal([]),
      activeTableTotalItems: signal(0),
      activeTableTotalPages: signal(1),
      activeTablePageRangeEnd: signal(0),
      activeTablePageNumbers: signal([1]),
      showPagination: signal(false),
      load: vi.fn().mockResolvedValue(undefined),
      setActiveTab: vi.fn(),
      openStakeholdersModal: vi.fn(),
      closeStakeholdersModal: vi.fn(),
      applyStakeholders: vi.fn(),
      goToPage: vi.fn(),
      nextPage: vi.fn(),
      prevPage: vi.fn(),
    };
    mockUserSvc = { role: signal('ADMIN') };

    TestBed.configureTestingModule({
      imports: [ProjectDetailPageComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: mockRoute },
        { provide: UserService, useValue: mockUserSvc },
      ],
    });

    TestBed.overrideComponent(ProjectDetailPageComponent, {
      set: { providers: [{ provide: ProjectDetailStore, useValue: mockStore }] },
    });
  });

  afterEach(() => vi.clearAllMocks());

  it('creates', () => {
    const fixture = TestBed.createComponent(ProjectDetailPageComponent);
    expect(() => fixture.detectChanges()).not.toThrow();
  });

  it('calls store.load with the route id on init', () => {
    const fixture = TestBed.createComponent(ProjectDetailPageComponent);
    fixture.detectChanges();
    expect(mockStore.load).toHaveBeenCalledWith('p-1');
  });

  it('renders the project name and status badge', () => {
    const fixture = TestBed.createComponent(ProjectDetailPageComponent);
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Acme App');
    expect(text).toContain('Active');
  });

  it('renders the employees onboard count', () => {
    const fixture = TestBed.createComponent(ProjectDetailPageComponent);
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('3');
  });

  it('renders the formatted start and end dates', () => {
    mockStore.project.set(makeProject({ startDate: '2025-12-01', endDate: '2025-12-31' }));
    const fixture = TestBed.createComponent(ProjectDetailPageComponent);
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('1 December 2025');
    expect(text).toContain('31 December 2025');
  });

  it('renders a dash on either side of the duration when start and end dates are missing', () => {
    const fixture = TestBed.createComponent(ProjectDetailPageComponent);
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Duration');
    expect(text).toContain('— - —');
  });

  it('switches to the stakeholders tab on click', () => {
    const fixture = TestBed.createComponent(ProjectDetailPageComponent);
    fixture.detectChanges();
    const tabs = (fixture.nativeElement as HTMLElement).querySelectorAll('[role="tab"]');
    const stakeholdersTabHost = Array.from(tabs).find((el) =>
      el.textContent?.includes('Stakeholders'),
    ) as HTMLElement;
    (stakeholdersTabHost.querySelector('button') as HTMLButtonElement).click();
    expect(mockStore.setActiveTab).toHaveBeenCalledWith('stakeholders');
  });

  it('opens the stakeholders modal when the manage button is clicked', () => {
    const fixture = TestBed.createComponent(ProjectDetailPageComponent);
    fixture.detectChanges();
    const button = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('button'),
    ).find((b) => b.textContent?.includes('Manage')) as HTMLButtonElement;
    button.click();
    expect(mockStore.openStakeholdersModal).toHaveBeenCalled();
  });

  it('hides the manage button for roles without permission', () => {
    mockUserSvc.role.set('STAFFING_TEAM');
    const fixture = TestBed.createComponent(ProjectDetailPageComponent);
    fixture.detectChanges();
    const button = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('button'),
    ).find((b) => b.textContent?.includes('Manage'));
    expect(button).toBeUndefined();
  });

  it('hides the manage button for a non-Internal project, even with permission', () => {
    mockStore.project.set(makeProject({ type: 'External' }));
    const fixture = TestBed.createComponent(ProjectDetailPageComponent);
    fixture.detectChanges();
    const button = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('button'),
    ).find((b) => b.textContent?.includes('Manage'));
    expect(button).toBeUndefined();
  });

  it('shows the select-stakeholders modal when stakeholdersModalOpen is true', () => {
    mockStore.stakeholdersModalOpen.set(true);
    const fixture = TestBed.createComponent(ProjectDetailPageComponent);
    fixture.detectChanges();
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('auts-select-stakeholders-modal'),
    ).toBeTruthy();
  });
});
