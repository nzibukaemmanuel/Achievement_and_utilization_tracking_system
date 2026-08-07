import { TestBed } from '@angular/core/testing';
import { signal, type Signal, type WritableSignal } from '@angular/core';
import { provideRouter, Router } from '@angular/router';
import { ProjectsTabComponent } from './projects-tab.component';
import { AuditLogService } from '@core/services/audit-log/audit-log.service';
import { ProjectsService } from '@core/services/resources/projects.service';
import { usePagination } from '@helpers/pagination.utils';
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
  openMenuProjectId: WritableSignal<string | null>;
  selectedProject: WritableSignal<Project | null>;
  filteredProjects: Signal<readonly Project[]>;
  pagination: ReturnType<typeof usePagination>;
  load: ReturnType<typeof vi.fn>;
  updateBonusEligibility: ReturnType<typeof vi.fn>;
  onSearch: ReturnType<typeof vi.fn>;
  onTypeFilter: ReturnType<typeof vi.fn>;
  toggleBonusMenu: ReturnType<typeof vi.fn>;
  selectBonusEligibility: ReturnType<typeof vi.fn>;
  closeBonusMenu: ReturnType<typeof vi.fn>;
  openProjectDetail: ReturnType<typeof vi.fn>;
  closeProjectDetail: ReturnType<typeof vi.fn>;
}

describe('ProjectsTabComponent', () => {
  let mockSvc: MockProjectsSvc;

  const create = (projects: Project[] = []) => {
    mockSvc.projects.set(projects);
    mockSvc.filteredProjects = signal(projects);
    const fixture = TestBed.createComponent(ProjectsTabComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    const projects = signal<readonly Project[]>([]);
    const filteredProjects = signal<readonly Project[]>([]);
    mockSvc = {
      projects,
      loading: signal(false),
      searchQuery: signal(''),
      typeFilter: signal(''),
      openMenuProjectId: signal<string | null>(null),
      selectedProject: signal<Project | null>(null),
      filteredProjects,
      pagination: usePagination(filteredProjects as unknown as Signal<Project[]>),
      load: vi.fn().mockResolvedValue(undefined),
      updateBonusEligibility: vi.fn().mockResolvedValue(undefined),
      onSearch: vi.fn(),
      onTypeFilter: vi.fn(),
      toggleBonusMenu: vi.fn(),
      selectBonusEligibility: vi.fn(),
      closeBonusMenu: vi.fn(),
      openProjectDetail: vi.fn(),
      closeProjectDetail: vi.fn(),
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
});
