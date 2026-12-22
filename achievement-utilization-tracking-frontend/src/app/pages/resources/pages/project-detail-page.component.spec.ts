import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { ProjectDetailPageComponent } from './project-detail-page.component';
import { ProjectDetailStore } from '@store/project-detail.store';
import { UserService } from '@core/services/user/user.service';
import { ScoringFrameworksService } from '@core/services/configurations/scoring-frameworks.service';
import type {
  Project,
  ProjectFrameworkHistoryRow,
  ProjectPiHistoryItem,
  Stakeholder,
} from '@core/types/project.types';

const makeProject = (overrides: Partial<Project> = {}): Project => ({
  id: 'p-1',
  name: 'Acme App',
  clientName: 'Acme Corp',
  type: 'Internal',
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
    activeTablePaginatedItems: ReturnType<
      typeof signal<(ProjectPiHistoryItem | ProjectFrameworkHistoryRow | Stakeholder)[]>
    >;
    activeTableTotalItems: ReturnType<typeof signal<number>>;
    activeTableTotalPages: ReturnType<typeof signal<number>>;
    activeTablePageRangeEnd: ReturnType<typeof signal<number>>;
    activeTablePageNumbers: ReturnType<typeof signal<(number | '...')[]>>;
    showPagination: ReturnType<typeof signal<boolean>>;
    activeFramework: ReturnType<typeof signal<{ id: string; name: string } | null>>;
    viewingFrameworkId: ReturnType<typeof signal<string | null>>;
    selectedAssignment: ReturnType<typeof signal<ProjectFrameworkHistoryRow | null>>;
    assignmentScoresStatus: ReturnType<typeof signal<'idle' | 'loading' | 'loaded' | 'not-found' | 'error'>>;
    assignmentScores: ReturnType<typeof signal<null>>;
    openAssignment: ReturnType<typeof vi.fn>;
    closeAssignment: ReturnType<typeof vi.fn>;
    openFrameworkModal: ReturnType<typeof vi.fn>;
    closeFrameworkModal: ReturnType<typeof vi.fn>;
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
      activeFramework: signal(null),
      viewingFrameworkId: signal(null),
      selectedAssignment: signal(null),
      assignmentScoresStatus: signal('idle'),
      assignmentScores: signal(null),
      openAssignment: vi.fn(),
      closeAssignment: vi.fn(),
      openFrameworkModal: vi.fn(),
      closeFrameworkModal: vi.fn(),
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
        {
          provide: ScoringFrameworksService,
          useValue: {
            getById: vi
              .fn()
              .mockResolvedValue({ name: '', status: 'Active', piCodes: [], metrics: [] }),
          },
        },
      ],
    });

    TestBed.overrideComponent(ProjectDetailPageComponent, {
      set: { providers: [{ provide: ProjectDetailStore, useValue: mockStore }] },
    });
  });

  afterEach(() => vi.clearAllMocks());

  it('lists the project facts without a Bonus Eligible line', () => {
    const fixture = TestBed.createComponent(ProjectDetailPageComponent);
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    for (const label of ['Project Type', 'Client Name', 'Duration', 'Employees Onboard']) {
      expect(text).toContain(label);
    }
    expect(text).not.toContain('Bonus Eligible');
  });

  describe('framework history', () => {
    const row = (
      overrides: Partial<ProjectFrameworkHistoryRow> = {},
    ): ProjectFrameworkHistoryRow => ({
      id: 'e1',
      code: 'PI-26.4',
      status: 'ONGOING',
      framework: 'IPT-Scoring Framework.v1',
      assignmentDate: 'Oct 12, 2025',
      endDate: null,
      isCurrent: true,
      assignedBy: 'Bright Chris',
      piId: 'pi-1',
      frameworkId: 'fw-1',
      replaced: false,
      ...overrides,
    });

    const show = (rows: ProjectFrameworkHistoryRow[]) => {
      mockStore.activeTablePaginatedItems.set(rows);
      mockStore.activeTableTotalItems.set(rows.length);
      const fixture = TestBed.createComponent(ProjectDetailPageComponent);
      fixture.detectChanges();
      return fixture.nativeElement as HTMLElement;
    };

    it('makes the rows with a framework clickable and leaves the others alone', () => {
      const root = show([
        row({ id: 'e1' }),
        row({ id: 'pi-pi-2', framework: '—', frameworkId: null }),
      ]);

      const [withFramework, without] = Array.from(root.querySelectorAll('tbody tr'));

      expect(withFramework.getAttribute('tabindex')).toBe('0');
      expect(withFramework.className).toContain('cursor-pointer');
      expect(without.hasAttribute('tabindex')).toBe(false);
      expect(without.className).not.toContain('cursor-pointer');
    });

    it('has a column for each fact the history records', () => {
      const text = show([row()]).textContent ?? '';
      for (const header of [
        'PI Name',
        'Scoring Framework',
        'Assignment date',
        'End date',
        'Assigned By',
        'Status',
      ]) {
        expect(text).toContain(header);
      }
    });

    it('shows the framework, who assigned it and when', () => {
      const text = show([row()]).textContent ?? '';
      for (const value of ['PI-26.4', 'IPT-Scoring Framework.v1', 'Oct 12, 2025', 'Bright Chris']) {
        expect(text).toContain(value);
      }
    });

    it('marks the assignment that still applies as Current', () => {
      expect(show([row()]).textContent).toContain('Current');
    });

    it('shows the end date of an assignment that no longer applies', () => {
      const text =
        show([row({ isCurrent: false, endDate: 'Jan 15, 2026', status: 'COMPLETED' })])
          .textContent ?? '';
      expect(text).toContain('Jan 15, 2026');
      expect(text).not.toContain('Current');
    });

    it('keeps a replaced framework listed next to the one that replaced it', () => {
      const text =
        show([
          row({ id: 'e2', framework: 'IPT-Scoring Framework.v2' }),
          row({
            id: 'e1',
            framework: 'IPT-Scoring Framework.v1',
            isCurrent: false,
            endDate: 'Nov 1, 2025',
          }),
        ]).textContent ?? '';
      expect(text).toContain('IPT-Scoring Framework.v1');
      expect(text).toContain('IPT-Scoring Framework.v2');
      expect(text).toContain('Nov 1, 2025');
    });

    it('offers no way to delete a history entry', () => {
      const html = show([row()]);
      expect(html.querySelector('[aria-label*="Delete" i], [aria-label*="Remove" i]')).toBeNull();
      expect(html.textContent).not.toMatch(/delete|remove/i);
    });
  });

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

  it('has no Active Scoring Framework card', () => {
    const fixture = TestBed.createComponent(ProjectDetailPageComponent);
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('STAKEHOLDERS ON BOARD');
    expect(text).not.toContain('ACTIVE SCORING FRAMEWORK');
    expect(text).not.toContain('View Scoring Metrics');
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

  describe('assignment card', () => {
    const historyRow = (
      overrides: Partial<ProjectFrameworkHistoryRow> = {},
    ): ProjectFrameworkHistoryRow => ({
      id: 'e1',
      code: 'PI-28.4',
      status: 'UPCOMING',
      framework: 'Standard',
      assignmentDate: 'Oct 12, 2026',
      endDate: null,
      isCurrent: true,
      assignedBy: 'Alice Admin',
      piId: 'pi-1',
      frameworkId: 'fw-1',
      replaced: false,
      ...overrides,
    });
    const click = (row: unknown) => {
      const fixture = TestBed.createComponent(ProjectDetailPageComponent);
      fixture.detectChanges();
      (fixture.componentInstance as unknown as { onRowClick(r: unknown): void }).onRowClick(row);
    };

    it('opens the card of the row that is clicked', () => {
      const row = historyRow();

      click(row);

      expect(mockStore.openAssignment).toHaveBeenCalledWith(row);
    });

    it('opens the card of the other row when another is clicked', () => {
      const first = historyRow({ id: 'e1' });
      const second = historyRow({ id: 'e2', framework: 'Replacement', frameworkId: 'fw-2' });

      click(first);
      click(second);

      expect(mockStore.openAssignment).toHaveBeenNthCalledWith(1, first);
      expect(mockStore.openAssignment).toHaveBeenNthCalledWith(2, second);
    });

    it('does not open a card for a PI without a framework', () => {
      click(historyRow({ id: 'pi-pi-1', framework: '—', frameworkId: null }));

      expect(mockStore.openAssignment).not.toHaveBeenCalled();
    });

    it('ignores a click on a stakeholder row', () => {
      click(makeStakeholder());

      expect(mockStore.openAssignment).not.toHaveBeenCalled();
    });

    it('shows the card for the selected assignment', () => {
      mockStore.selectedAssignment.set(historyRow());
      const fixture = TestBed.createComponent(ProjectDetailPageComponent);
      fixture.detectChanges();

      const card = (fixture.nativeElement as HTMLElement).querySelector(
        'auts-framework-assignment-history-modal',
      );
      expect(card?.textContent).toContain('PI-28.4 · Standard');
    });

    it('closes the card from the store', () => {
      mockStore.selectedAssignment.set(historyRow());
      const fixture = TestBed.createComponent(ProjectDetailPageComponent);
      fixture.detectChanges();

      (fixture.nativeElement as HTMLElement)
        .querySelector<HTMLElement>('auts-framework-assignment-history-modal auts-button button')
        ?.click();

      expect(mockStore.closeAssignment).toHaveBeenCalled();
    });
  });
});
