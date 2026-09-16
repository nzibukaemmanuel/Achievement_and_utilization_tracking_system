import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { signal, type Signal, type WritableSignal } from '@angular/core';
import { provideRouter, Router } from '@angular/router';
import { ProjectsTabComponent } from './projects-tab.component';
import { AuditLogService } from '@core/services/audit-log/audit-log.service';
import { ProjectsService } from '@core/services/resources/projects.service';
import { Project } from '@core/types/project.types';

const makeProject = (overrides: Partial<Project> = {}): Project => ({
  id: 'p-1',
  name: 'Acme App',
  externalId: null,
  clientName: 'Acme Corp',
  type: 'Client',
  bonusEligibility: 'Client',
  status: 'Active',
  ...overrides,
});

interface MockProjectsSvc {
  projects: WritableSignal<readonly Project[]>;
  loading: WritableSignal<boolean>;
  searchQuery: WritableSignal<string>;
  typeFilter: WritableSignal<string>;
  dateFromFilter: WritableSignal<Date | null>;
  dateToFilter: WritableSignal<Date | null>;
  openMenuProjectId: WritableSignal<string | null>;
  selectedProject: WritableSignal<Project | null>;
  tableRows: WritableSignal<readonly Project[]>;
  filteredProjects: Signal<readonly Project[]>;
  currentPage: WritableSignal<number>;
  pageSize: WritableSignal<number>;
  tableMeta: WritableSignal<{ totalElements: number; totalPages: number; currentPage: number }>;
  totalElements: Signal<number>;
  totalPages: Signal<number>;
  pageRangeEnd: Signal<number>;
  pageNumbers: Signal<(number | '...')[]>;
  load: ReturnType<typeof vi.fn>;
  updateBonusEligibility: ReturnType<typeof vi.fn>;
  onSearch: ReturnType<typeof vi.fn>;
  onTypeFilter: ReturnType<typeof vi.fn>;
  onDateFromFilter: ReturnType<typeof vi.fn>;
  onDateToFilter: ReturnType<typeof vi.fn>;
  toggleBonusMenu: ReturnType<typeof vi.fn>;
  selectBonusEligibility: ReturnType<typeof vi.fn>;
  closeBonusMenu: ReturnType<typeof vi.fn>;
  openProjectDetail: ReturnType<typeof vi.fn>;
  closeProjectDetail: ReturnType<typeof vi.fn>;
  goToPage: ReturnType<typeof vi.fn>;
  nextPage: ReturnType<typeof vi.fn>;
  prevPage: ReturnType<typeof vi.fn>;
}

describe('ProjectsTabComponent', () => {
  let mockSvc: MockProjectsSvc;
  let filteredProjectsSignal: WritableSignal<readonly Project[]>;

  const create = (projects: Project[] = []) => {
    mockSvc.projects.set(projects);
    filteredProjectsSignal.set(projects);
    const fixture = TestBed.createComponent(ProjectsTabComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    const projects = signal<readonly Project[]>([]);
    const filteredProjects = signal<readonly Project[]>([]);
    filteredProjectsSignal = filteredProjects;
    mockSvc = {
      projects,
      loading: signal(false),
      searchQuery: signal(''),
      typeFilter: signal(''),
      dateFromFilter: signal<Date | null>(null),
      dateToFilter: signal<Date | null>(null),
      openMenuProjectId: signal<string | null>(null),
      selectedProject: signal<Project | null>(null),
      tableRows: signal<readonly Project[]>([]),
      filteredProjects,
      currentPage: signal(1),
      pageSize: signal(10),
      tableMeta: signal({ totalElements: 0, totalPages: 1, currentPage: 0 }),
      totalElements: signal(0),
      totalPages: signal(1),
      pageRangeEnd: signal(0),
      pageNumbers: signal([1]),
      load: vi.fn().mockResolvedValue(undefined),
      updateBonusEligibility: vi.fn().mockResolvedValue(undefined),
      onSearch: vi.fn(),
      onTypeFilter: vi.fn(),
      onDateFromFilter: vi.fn(),
      onDateToFilter: vi.fn(),
      toggleBonusMenu: vi.fn(),
      selectBonusEligibility: vi.fn(),
      closeBonusMenu: vi.fn(),
      openProjectDetail: vi.fn(),
      closeProjectDetail: vi.fn(),
      goToPage: vi.fn(),
      nextPage: vi.fn(),
      prevPage: vi.fn(),
    };

    TestBed.configureTestingModule({
      imports: [ProjectsTabComponent],
      providers: [
        provideRouter([]),
        { provide: ProjectsService, useValue: mockSvc },
        {
          provide: AuditLogService,
          useValue: {
            syncState: signal({
              lastResourceSyncDate: null,
              lastClockItSyncDate: null,
              lastSonarSyncDate: null,
              resourceSyncSummary: null,
              clockItSyncSummary: null,
              sonarSyncSummary: null,
            }),
          },
        },
      ],
    });
  });

  afterEach(() => vi.clearAllMocks());

  it('renders without errors', () => {
    expect(() => create()).not.toThrow();
  });

  it('exposes svc for template binding', () => {
    const fixture = create([makeProject()]);
    expect(fixture.componentInstance['svc']).toBe(mockSvc);
  });

  it('delegates document click to svc.closeBonusMenu', () => {
    const fixture = create([makeProject()]);
    const event = new MouseEvent('click');
    fixture.componentInstance['onDocumentClick'](event);
    expect(mockSvc.closeBonusMenu).toHaveBeenCalledWith(event);
  });

  it('navigates to the project detail route for an internal project', () => {
    const fixture = create([makeProject({ type: 'Internal' })]);
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate');
    fixture.componentInstance['viewProject'](makeProject({ type: 'Internal' }));
    expect(navigateSpy).toHaveBeenCalledWith(['/resources/projects', 'p-1']);
    expect(mockSvc.openProjectDetail).not.toHaveBeenCalled();
  });

  it('opens the project detail modal for a client project instead of navigating', () => {
    const fixture = create([makeProject({ type: 'External' })]);
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate');
    const clientProject = makeProject({ type: 'External' });
    fixture.componentInstance['viewProject'](clientProject);
    expect(mockSvc.openProjectDetail).toHaveBeenCalledWith(clientProject);
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('renders formatted start and end date columns', () => {
    const fixture = create([makeProject({ startDate: '2025-12-01', endDate: '2025-12-31' })]);
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('1 December 2025');
    expect(text).toContain('31 December 2025');
  });

  it('forwards date filter changes to the service', () => {
    const fixture = create([makeProject()]);
    const toolbar = fixture.debugElement.query(By.css('auts-projects-toolbar')).componentInstance;
    const from = new Date(2025, 11, 1);
    toolbar.dateFromChange.emit(from);
    expect(mockSvc.onDateFromFilter).toHaveBeenCalledWith(from);
  });
});
