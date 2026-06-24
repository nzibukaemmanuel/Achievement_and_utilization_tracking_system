import { TestBed } from '@angular/core/testing';
import { signal, type Signal, type WritableSignal } from '@angular/core';
import { ClockItTabComponent } from './clock-it-tab.component';
import { AuditLogService } from '@core/services/audit-log/audit-log.service';
import { ClockItService } from '@core/services/resources/clock-it.service';
import { ProjectsService } from '@core/services/resources/projects.service';
import type { ClockItEntry } from '@core/types/clock-it.types';
import type { FilterOption } from '@core/types/filter-option.types';
import { usePagination } from '@helpers/pagination.utils';
import { Project } from '@core/types/project.types';

const makeEntry = (overrides: Partial<ClockItEntry> = {}): ClockItEntry => ({
  id: 'c-1',
  employeeName: 'Alice Boateng',
  employeeInitials: 'AB',
  projectName: 'Acme App',
  period: 'March-2025',
  ...overrides,
});

interface MockClockItSvc {
  entries: WritableSignal<readonly ClockItEntry[]>;
  loading: WritableSignal<boolean>;
  searchQuery: WritableSignal<string>;
  projectFilter: WritableSignal<string>;
  periodFilter: WritableSignal<string>;
  projectOptions: WritableSignal<FilterOption[]>;
  filteredEntries: Signal<readonly ClockItEntry[]>;
  pagination: ReturnType<typeof usePagination>;
  load: ReturnType<typeof vi.fn>;
  sync: ReturnType<typeof vi.fn>;
  onSearch: ReturnType<typeof vi.fn>;
  onProjectFilter: ReturnType<typeof vi.fn>;
  onPeriodFilter: ReturnType<typeof vi.fn>;
  navigateToPage: ReturnType<typeof vi.fn>;
  getPageButtonClasses: ReturnType<typeof vi.fn>;
}

describe('ClockItTabComponent', () => {
  let mockClockItSvc: MockClockItSvc;
  let mockProjectsSvc: {
    projects: WritableSignal<readonly Project[]>;
    loading: WritableSignal<boolean>;
    load: ReturnType<typeof vi.fn>;
  };

  const create = (entries: ClockItEntry[] = []) => {
    mockClockItSvc.entries.set(entries);
    mockClockItSvc.filteredEntries = signal(entries);
    const fixture = TestBed.createComponent(ClockItTabComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    const entries = signal<readonly ClockItEntry[]>([]);
    const filteredEntries = signal<readonly ClockItEntry[]>([]);
    mockClockItSvc = {
      entries,
      loading: signal(false),
      searchQuery: signal(''),
      projectFilter: signal(''),
      periodFilter: signal(''),
      projectOptions: signal<FilterOption[]>([{ value: '', label: 'All projects' }]),
      filteredEntries,
      pagination: usePagination(filteredEntries as unknown as Signal<ClockItEntry[]>),
      load: vi.fn().mockResolvedValue(undefined),
      sync: vi.fn().mockResolvedValue(undefined),
      onSearch: vi.fn(),
      onProjectFilter: vi.fn(),
      onPeriodFilter: vi.fn(),
      navigateToPage: vi.fn(),
      getPageButtonClasses: vi.fn().mockReturnValue(''),
    };
    mockProjectsSvc = {
      projects: signal<readonly Project[]>([]),
      loading: signal(false),
      load: vi.fn().mockResolvedValue(undefined),
    };

    TestBed.configureTestingModule({
      imports: [ClockItTabComponent],
      providers: [
        { provide: ClockItService, useValue: mockClockItSvc },
        { provide: ProjectsService, useValue: mockProjectsSvc },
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
    const fixture = create([makeEntry()]);
    expect(fixture.componentInstance['svc']).toBe(mockClockItSvc);
  });
});
