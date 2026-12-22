import { TestBed } from '@angular/core/testing';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import { signal, type Signal, type WritableSignal } from '@angular/core';
import { ClockItTabComponent } from './clock-it-tab.component';
import { AuditLogService } from '@core/services/audit-log/audit-log.service';
import { ClockItService } from '@core/services/resources/clock-it.service';
import type { ClockItEntry } from '@core/types/clock-it.types';
import type { ClockItSyncAfterState, SyncState } from '@core/types/audit-log.types';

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
  let syncState: WritableSignal<SyncState>;

  const emptySyncState = (): SyncState => ({
    lastResourceSyncDate: null,
    lastClockItSyncDate: null,
    lastSonarSyncDate: null,
    resourceSyncSummary: null,
    clockItSyncSummary: null,
    sonarSyncSummary: null,
  });

  const create = (entries: ClockItEntry[] = []) => {
    mockClockItSvc.entries.set(entries);
    mockClockItSvc.filteredEntries = signal(entries);
    const fixture = TestBed.createComponent(ClockItTabComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    syncState = signal(emptySyncState());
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
        { provide: Apollo, useValue: { query: () => of({ data: null }) } },
        {
          provide: AuditLogService,
          useValue: { syncState },
        },
      ],
    });
  });

  afterEach(() => vi.clearAllMocks());

  it('renders without errors', () => {
    expect(() => create()).not.toThrow();
  });

  describe('sub tabs', () => {
    const tabButton = (root: HTMLElement, label: string): HTMLButtonElement =>
      Array.from(root.querySelectorAll<HTMLButtonElement>('[role="tab"]')).find(
        (b) => b.textContent?.trim() === label,
      ) as HTMLButtonElement;

    it('opens on the Entries tab without the unmatched section', () => {
      const fixture = create();
      const root: HTMLElement = fixture.nativeElement;
      expect(tabButton(root, 'Entries').getAttribute('aria-selected')).toBe('true');
      expect(root.querySelector('auts-clock-it-toolbar')).not.toBeNull();
      expect(root.querySelector('auts-clock-it-unmatched')).toBeNull();
    });

    it('switches to the unmatched entries tab and back', () => {
      const fixture = create();
      const root: HTMLElement = fixture.nativeElement;

      tabButton(root, 'Unmatched Entries').click();
      fixture.detectChanges();
      expect(root.querySelector('auts-clock-it-unmatched')).not.toBeNull();
      expect(root.querySelector('auts-clock-it-toolbar')).toBeNull();

      tabButton(root, 'Entries').click();
      fixture.detectChanges();
      expect(root.querySelector('auts-clock-it-unmatched')).toBeNull();
      expect(root.querySelector('auts-clock-it-toolbar')).not.toBeNull();
    });
  });

  describe('sync status', () => {
    const setSummary = (summary: ClockItSyncAfterState) => {
      syncState.set({
        ...emptySyncState(),
        lastClockItSyncDate: '29 May 2026',
        clockItSyncSummary: summary,
      });
    };

    it('shows no status when the last sync recorded no outcome', () => {
      setSummary({ entryCount: 4 });
      const fixture = create();
      expect(fixture.componentInstance['syncStatus']()).toBeNull();
      expect(fixture.nativeElement.querySelector('[data-testid="sync-status"]')).toBeNull();
    });

    it('shows the Success status and no error after a successful sync', () => {
      setSummary({ entryCount: 4, status: 'SUCCESS' });
      const fixture = create();
      expect(
        fixture.nativeElement.querySelector('[data-testid="sync-status"]').textContent,
      ).toContain('Success');
      expect(fixture.nativeElement.querySelector('[data-testid="sync-error"]')).toBeNull();
    });

    it('shows the Failed status and the error after a failed sync', () => {
      setSummary({
        entryCount: 4,
        status: 'FAILED',
        error: 'Could not reach the Clock-IT service.',
      });
      const fixture = create();
      expect(
        fixture.nativeElement.querySelector('[data-testid="sync-status"]').textContent,
      ).toContain('Failed');
      expect(
        fixture.nativeElement.querySelector('[data-testid="sync-error"]').textContent,
      ).toContain('Could not reach the Clock-IT service.');
    });
  });

  it('exposes svc for template binding', () => {
    const fixture = create([makeEntry()]);
    expect(fixture.componentInstance['svc']).toBe(mockClockItSvc);
  });
});
