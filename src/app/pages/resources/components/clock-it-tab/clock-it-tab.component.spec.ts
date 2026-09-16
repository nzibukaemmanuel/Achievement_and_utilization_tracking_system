import { TestBed } from '@angular/core/testing';
import { signal, type Signal, type WritableSignal } from '@angular/core';
import { ClockItTabComponent } from './clock-it-tab.component';
import { AuditLogService } from '@core/services/audit-log/audit-log.service';
import { ClockItService } from '@core/services/resources/clock-it.service';
import type { ClockItEntry } from '@core/types/clock-it.types';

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
  periodFilter: WritableSignal<string>;
  filteredEntries: Signal<readonly ClockItEntry[]>;
  currentPage: WritableSignal<number>;
  pageSize: WritableSignal<number>;
  tableMeta: WritableSignal<{ totalElements: number; totalPages: number; currentPage: number }>;
  totalElements: Signal<number>;
  totalPages: Signal<number>;
  pageRangeEnd: Signal<number>;
  pageNumbers: Signal<(number | '...')[]>;
  load: ReturnType<typeof vi.fn>;
  sync: ReturnType<typeof vi.fn>;
  onSearch: ReturnType<typeof vi.fn>;
  onPeriodFilter: ReturnType<typeof vi.fn>;
  goToPage: ReturnType<typeof vi.fn>;
  nextPage: ReturnType<typeof vi.fn>;
  prevPage: ReturnType<typeof vi.fn>;
}

describe('ClockItTabComponent', () => {
  let mockClockItSvc: MockClockItSvc;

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
      periodFilter: signal(''),
      filteredEntries,
      currentPage: signal(1),
      pageSize: signal(10),
      tableMeta: signal({ totalElements: 0, totalPages: 1, currentPage: 0 }),
      totalElements: signal(0),
      totalPages: signal(1),
      pageRangeEnd: signal(0),
      pageNumbers: signal([1]),
      load: vi.fn().mockResolvedValue(undefined),
      sync: vi.fn().mockResolvedValue(undefined),
      onSearch: vi.fn(),
      onPeriodFilter: vi.fn(),
      goToPage: vi.fn(),
      nextPage: vi.fn(),
      prevPage: vi.fn(),
    };

    TestBed.configureTestingModule({
      imports: [ClockItTabComponent],
      providers: [
        { provide: ClockItService, useValue: mockClockItSvc },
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
