import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { ResourcesStore } from './resources.store';
import { ProjectsService } from '@core/services/resources/projects.service';
import { EmployeesService } from '@core/services/resources/employees.service';
import { ClockItService } from '@core/services/resources/clock-it.service';
import { AuditLogService } from '@core/services/audit-log/audit-log.service';
import { ToastService } from '@core/services/toast/toast.service';
import { SonarProjectsService } from '@core/services/resources/sonar-projects.service';
import { StakeholdersService } from '@core/services/resources/stakeholders.service';
import type { Project } from '@core/types/project.types';
import type { Employee } from '@core/types/employee.types';
import type { ClockItEntry } from '@core/types/clock-it.types';

const makeProject = (overrides: Partial<Project> = {}): Project => ({
  id: 'p-1',
  name: 'Project Alpha',
  type: 'Client',
  bonusEligibility: 'Client',
  status: 'Active',
  ...overrides,
});

describe('ResourcesStore', () => {
  let store: InstanceType<typeof ResourcesStore>;
  let mockProjectsSvc: {
    projects: ReturnType<typeof signal<readonly Project[]>>;
    loading: ReturnType<typeof signal<boolean>>;
    load: ReturnType<typeof vi.fn>;
    loadTablePage: ReturnType<typeof vi.fn>;
    updateBonusEligibility: ReturnType<typeof vi.fn>;
    syncResources: ReturnType<typeof vi.fn>;
  };
  let mockEmployeesSvc: {
    employees: ReturnType<typeof signal<readonly Employee[]>>;
    loading: ReturnType<typeof signal<boolean>>;
    load: ReturnType<typeof vi.fn>;
    loadTablePage: ReturnType<typeof vi.fn>;
  };
  let mockClockItSvc: {
    entries: ReturnType<typeof signal<readonly ClockItEntry[]>>;
    loading: ReturnType<typeof signal<boolean>>;
    load: ReturnType<typeof vi.fn>;
    syncClockEntries: ReturnType<typeof vi.fn>;
  };
  let mockAuditLogSvc: {
    loadSyncDates: ReturnType<typeof vi.fn>;
  };
  let mockToast: {
    success: ReturnType<typeof vi.fn>;
    error: ReturnType<typeof vi.fn>;
  };
  let mockSonarSvc: {
    loading: ReturnType<typeof signal<boolean>>;
    loadingInitial: ReturnType<typeof signal<boolean>>;
    load: ReturnType<typeof vi.fn>;
    sync: ReturnType<typeof vi.fn>;
  };
  let mockStakeholdersSvc: {
    loading: ReturnType<typeof signal<boolean>>;
    load: ReturnType<typeof vi.fn>;
    loadTablePage: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    mockProjectsSvc = {
      projects: signal<readonly Project[]>([]),
      loading: signal(false),
      load: vi.fn().mockResolvedValue(undefined),
      loadTablePage: vi.fn().mockResolvedValue(undefined),
      updateBonusEligibility: vi.fn().mockResolvedValue(undefined),
      syncResources: vi.fn().mockResolvedValue(undefined),
    };
    mockEmployeesSvc = {
      employees: signal<readonly Employee[]>([]),
      loading: signal(false),
      load: vi.fn().mockResolvedValue(undefined),
      loadTablePage: vi.fn().mockResolvedValue(undefined),
    };
    mockClockItSvc = {
      entries: signal<readonly ClockItEntry[]>([]),
      loading: signal(false),
      load: vi.fn().mockResolvedValue(undefined),
      syncClockEntries: vi.fn().mockResolvedValue(undefined),
    };
    mockAuditLogSvc = {
      loadSyncDates: vi.fn().mockResolvedValue(undefined),
    };
    mockToast = {
      success: vi.fn(),
      error: vi.fn(),
    };
    mockSonarSvc = {
      loading: signal(false),
      loadingInitial: signal(false),
      load: vi.fn().mockResolvedValue(undefined),
      sync: vi.fn().mockResolvedValue(undefined),
    };
    mockStakeholdersSvc = {
      loading: signal(false),
      load: vi.fn().mockResolvedValue(undefined),
      loadTablePage: vi.fn().mockResolvedValue(undefined),
    };

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        ResourcesStore,
        { provide: ProjectsService, useValue: mockProjectsSvc },
        { provide: EmployeesService, useValue: mockEmployeesSvc },
        { provide: ClockItService, useValue: mockClockItSvc },
        { provide: AuditLogService, useValue: mockAuditLogSvc },
        { provide: ToastService, useValue: mockToast },
        { provide: SonarProjectsService, useValue: mockSonarSvc },
        { provide: StakeholdersService, useValue: mockStakeholdersSvc },
      ],
    });
    store = TestBed.inject(ResourcesStore);
  });

  afterEach(() => vi.clearAllMocks());

  // ── Initial state ────────────────────────────────────────────────────────────

  it('initialises clockItMonth as null', () => {
    expect(store.clockItMonth()).toBeNull();
  });

  it('initialises clockItYear as null', () => {
    expect(store.clockItYear()).toBeNull();
  });

  it('initialises clockItProjectId as empty string', () => {
    expect(store.clockItProjectId()).toBe('');
  });

  it('initialises all tabsLoaded flags as false', () => {
    const tabs = store.tabsLoaded();
    expect(tabs['projects']).toBe(false);
    expect(tabs['clock-it']).toBe(false);
    expect(tabs['employees']).toBe(false);
    expect(tabs['sonar-projects']).toBe(false);
    expect(tabs['stakeholders']).toBe(false);
  });

  // ── Computed ─────────────────────────────────────────────────────────────────

  it('allProjects reflects projects signal from service', () => {
    mockProjectsSvc.projects.set([makeProject()]);
    expect(store.allProjects()).toHaveLength(1);
    expect(store.allProjects()[0].name).toBe('Project Alpha');
  });

  it('allEmployees reflects employees signal from service', () => {
    mockEmployeesSvc.employees.set([
      {
        id: 'e-1',
        name: 'Alice',
        initials: 'AL',
        position: { id: 'sl-ex', name: 'Expert' },
        country: 'Ghana',
        projectAssignments: [],
      },
    ]);
    expect(store.allEmployees()).toHaveLength(1);
  });

  it('allClockItEntries reflects clock-it entries signal from service', () => {
    const entry = { id: 'ce-1', projectId: 'p-1', hours: 8 } as unknown as ClockItEntry;
    mockClockItSvc.entries.set([entry]);
    expect(store.allClockItEntries()).toHaveLength(1);
    expect(store.allClockItEntries()[0].id).toBe('ce-1');
  });

  it('loading is true when projectsSvc is loading', () => {
    mockProjectsSvc.loading.set(true);
    expect(store.loading()).toBe(true);
  });

  it('loading is true when employeesSvc is loading', () => {
    mockEmployeesSvc.loading.set(true);
    expect(store.loading()).toBe(true);
  });

  it('loading is true when clockItSvc is loading', () => {
    mockClockItSvc.loading.set(true);
    expect(store.loading()).toBe(true);
  });

  it('loading is true when sonarProjectsSvc is doing its initial load', () => {
    mockSonarSvc.loadingInitial.set(true);
    expect(store.loading()).toBe(true);
  });

  it('loading is true when stakeholdersSvc is loading', () => {
    mockStakeholdersSvc.loading.set(true);
    expect(store.loading()).toBe(true);
  });

  it('loading is false when no service is loading', () => {
    expect(store.loading()).toBe(false);
  });

  it('clockItProjectOptions has "All projects" entry as first element', () => {
    expect(store.clockItProjectOptions()[0]).toEqual({ value: '', label: 'All projects' });
  });

  it('clockItProjectOptions includes project entries from projectsSvc', () => {
    mockProjectsSvc.projects.set([makeProject({ id: 'p-1', name: 'Alpha' })]);
    const options = store.clockItProjectOptions();
    expect(options).toHaveLength(2);
    expect(options[1]).toEqual({ value: 'p-1', label: 'Alpha' });
  });

  it('clockItProjectOptions has only "All projects" when no projects exist', () => {
    expect(store.clockItProjectOptions()).toHaveLength(1);
  });

  // ── loadTab ───────────────────────────────────────────────────────────────────

  it('loadTab calls auditLogSvc.loadSyncDates on very first activation', async () => {
    await store.loadTab('projects');
    expect(mockAuditLogSvc.loadSyncDates).toHaveBeenCalledOnce();
  });

  it('loadTab does NOT call loadSyncDates on second activation', async () => {
    await store.loadTab('projects');
    await store.loadTab('employees');
    expect(mockAuditLogSvc.loadSyncDates).toHaveBeenCalledOnce();
  });

  it('loadTab(projects) calls projectsSvc.load()', async () => {
    await store.loadTab('projects');
    expect(mockProjectsSvc.load).toHaveBeenCalledOnce();
  });

  it('loadTab(employees) calls employeesSvc.load()', async () => {
    await store.loadTab('employees');
    expect(mockEmployeesSvc.load).toHaveBeenCalledOnce();
  });

  it('loadTab(clock-it) calls clockItSvc.load({})', async () => {
    await store.loadTab('clock-it');
    expect(mockClockItSvc.load).toHaveBeenCalledWith({});
  });

  it('loadTab(sonar-projects) calls sonarSvc.load()', async () => {
    await store.loadTab('sonar-projects');
    expect(mockSonarSvc.load).toHaveBeenCalledOnce();
  });

  it('loadTab(stakeholders) calls stakeholdersSvc.load()', async () => {
    await store.loadTab('stakeholders');
    expect(mockStakeholdersSvc.load).toHaveBeenCalledOnce();
  });

  it('loadTab marks tab as loaded', async () => {
    await store.loadTab('projects');
    expect(store.tabsLoaded()['projects']).toBe(true);
  });

  it('loadTab skips loading if tab is already loaded', async () => {
    await store.loadTab('projects');
    await store.loadTab('projects');
    expect(mockProjectsSvc.load).toHaveBeenCalledOnce();
  });

  it('loadTab rolls back tabsLoaded flag when load throws', async () => {
    mockProjectsSvc.load.mockRejectedValue(new Error('Network error'));
    await store.loadTab('projects');
    expect(store.tabsLoaded()['projects']).toBe(false);
  });

  it('loadTab rolls back employees tabsLoaded flag when load throws', async () => {
    mockEmployeesSvc.load.mockRejectedValue(new Error('Network error'));
    await store.loadTab('employees');
    expect(store.tabsLoaded()['employees']).toBe(false);
  });

  // ── filterProjectsByType ──────────────────────────────────────────────────────

  it('filterProjectsByType calls projectsSvc.load with the given type', async () => {
    await store.filterProjectsByType('Client');
    expect(mockProjectsSvc.load).toHaveBeenCalledWith('Client');
  });

  it('filterProjectsByType does not crash when projectsSvc throws', async () => {
    mockProjectsSvc.load.mockRejectedValue(new Error('GraphQL error'));
    await expect(store.filterProjectsByType('Client')).resolves.not.toThrow();
  });

  // ── filterClockItByProject ────────────────────────────────────────────────────

  it('filterClockItByProject sets clockItProjectId', async () => {
    await store.filterClockItByProject('p-42');
    expect(store.clockItProjectId()).toBe('p-42');
  });

  it('filterClockItByProject calls clockItSvc.load with projectId and current month/year', async () => {
    await store.filterClockItByProject('p-42');
    expect(mockClockItSvc.load).toHaveBeenCalledWith({
      projectId: 'p-42',
      month: null,
      year: null,
    });
  });

  it('filterClockItByProject with empty string resets project filter', async () => {
    await store.filterClockItByProject('p-1');
    await store.filterClockItByProject('');
    expect(store.clockItProjectId()).toBe('');
    expect(mockClockItSvc.load).toHaveBeenLastCalledWith({
      projectId: '',
      month: null,
      year: null,
    });
  });

  it('filterClockItByProject does not crash when clockItSvc throws', async () => {
    mockClockItSvc.load.mockRejectedValue(new Error('GraphQL error'));
    await expect(store.filterClockItByProject('p-1')).resolves.not.toThrow();
  });

  // ── filterClockItByPeriod ─────────────────────────────────────────────────────

  it('filterClockItByPeriod sets clockItMonth and clockItYear', async () => {
    await store.filterClockItByPeriod({ month: 3, year: 2025 });
    expect(store.clockItMonth()).toBe(3);
    expect(store.clockItYear()).toBe(2025);
  });

  it('filterClockItByPeriod with null clears month and year', async () => {
    await store.filterClockItByPeriod({ month: 3, year: 2025 });
    await store.filterClockItByPeriod(null);
    expect(store.clockItMonth()).toBeNull();
    expect(store.clockItYear()).toBeNull();
  });

  it('filterClockItByPeriod calls clockItSvc.load with period values', async () => {
    await store.filterClockItByPeriod({ month: 6, year: 2025 });
    expect(mockClockItSvc.load).toHaveBeenCalledWith({
      projectId: '',
      month: 6,
      year: 2025,
    });
  });

  it('filterClockItByPeriod includes active projectId in the load call', async () => {
    await store.filterClockItByProject('p-5');
    await store.filterClockItByPeriod({ month: 1, year: 2025 });
    expect(mockClockItSvc.load).toHaveBeenLastCalledWith({
      projectId: 'p-5',
      month: 1,
      year: 2025,
    });
  });

  it('filterClockItByPeriod does not crash when clockItSvc throws', async () => {
    mockClockItSvc.load.mockRejectedValue(new Error('GraphQL error'));
    await expect(store.filterClockItByPeriod({ month: 1, year: 2025 })).resolves.not.toThrow();
  });

  // ── updateProjectBonusEligibility ─────────────────────────────────────────────

  it('updateProjectBonusEligibility delegates to projectsSvc', async () => {
    await store.updateProjectBonusEligibility('p-1', 'Internal Approved');
    expect(mockProjectsSvc.updateBonusEligibility).toHaveBeenCalledWith('p-1', 'Internal Approved');
  });

  it('updateProjectBonusEligibility does not crash when projectsSvc throws', async () => {
    mockProjectsSvc.updateBonusEligibility.mockRejectedValue(new Error('GraphQL error'));
    await expect(store.updateProjectBonusEligibility('p-1', 'Client')).resolves.not.toThrow();
  });

  // ── syncClockItData ────────────────────────────────────────────────────────────

  it('syncClockItData calls clockItSvc.syncClockEntries', async () => {
    await store.syncClockItData();
    expect(mockClockItSvc.syncClockEntries).toHaveBeenCalledOnce();
  });

  it('syncClockItData calls auditLogSvc.loadSyncDates after sync', async () => {
    await store.syncClockItData();
    expect(mockAuditLogSvc.loadSyncDates).toHaveBeenCalled();
  });

  it('syncClockItData does not crash when syncClockEntries throws', async () => {
    mockClockItSvc.syncClockEntries.mockRejectedValue(new Error('Sync error'));
    await expect(store.syncClockItData()).resolves.not.toThrow();
  });

  it('syncClockItData does not call loadSyncDates when syncClockEntries throws', async () => {
    mockClockItSvc.syncClockEntries.mockRejectedValue(new Error('Sync error'));
    await store.syncClockItData();
    expect(mockAuditLogSvc.loadSyncDates).not.toHaveBeenCalled();
  });

  // ── syncResources ──────────────────────────────────────────────────────────────

  it('syncResources calls projectsSvc.syncResources', async () => {
    await store.syncResources();
    expect(mockProjectsSvc.syncResources).toHaveBeenCalledOnce();
  });

  it('syncResources calls auditLogSvc.loadSyncDates after sync', async () => {
    await store.syncResources();
    expect(mockAuditLogSvc.loadSyncDates).toHaveBeenCalled();
  });

  it('syncResources does not crash when syncResources throws', async () => {
    mockProjectsSvc.syncResources.mockRejectedValue(new Error('Sync error'));
    await expect(store.syncResources()).resolves.not.toThrow();
  });

  it('syncResources does not call loadSyncDates when syncResources throws', async () => {
    mockProjectsSvc.syncResources.mockRejectedValue(new Error('Sync error'));
    await store.syncResources();
    expect(mockAuditLogSvc.loadSyncDates).not.toHaveBeenCalled();
  });

  // ── syncSonarProjects ──────────────────────────────────────────────────────────

  it('syncSonarProjects calls sonarSvc.sync', async () => {
    await store.syncSonarProjects();
    expect(mockSonarSvc.sync).toHaveBeenCalledOnce();
  });

  it('syncSonarProjects does not crash when sonarSvc.sync throws', async () => {
    mockSonarSvc.sync.mockRejectedValue(new Error('Sync error'));
    await expect(store.syncSonarProjects()).resolves.not.toThrow();
  });
});
