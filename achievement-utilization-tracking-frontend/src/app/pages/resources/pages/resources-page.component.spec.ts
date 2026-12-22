import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { provideRouter } from '@angular/router';
import { ToastService } from '@core/services/toast/toast.service';
import { ResourcesPageComponent } from './resources-page.component';

const makeEmployee = (id = 'e-1', fullName = 'Alice Boateng', country = 'GHANA') => ({
  id,
  fullName,
  seniorityLevel: { id: 'sl-1', name: 'Senior' },
  country,
});

const makeProject = (id = 'p-1', name = 'Acme App') => ({
  id,
  name,
  clientName: 'Acme',
  type: 'Client',
  status: 'Active',
});

const makeClockItEntry = (id = 'c-1') => ({
  id,
  employee: { fullName: 'Alice Boateng' },
  project: { name: 'Acme App' },
  periodMonth: 3,
  periodYear: 2025,
});

describe('ResourcesPageComponent', () => {
  let mockApollo: {
    query: ReturnType<typeof vi.fn>;
    mutate: ReturnType<typeof vi.fn>;
  };
  let mockToast: {
    error: ReturnType<typeof vi.fn>;
    success: ReturnType<typeof vi.fn>;
    info: ReturnType<typeof vi.fn>;
  };

  const defaultQueryData = {
    employees: { content: [makeEmployee()] },
    assignments: { content: [] },
    projects: { content: [makeProject()] },
    clockitEntries: { content: [makeClockItEntry()] },
    piPeriods: { content: [] },
  };

  const setup = async (
    queryData = defaultQueryData,
    overrides?: { apolloQuery?: ReturnType<typeof vi.fn>; flushTimeout?: number },
  ) => {
    TestBed.resetTestingModule();
    mockApollo = {
      query: overrides?.apolloQuery ?? vi.fn().mockImplementation(() => of({ data: queryData })),
      mutate: vi.fn().mockReturnValue(of({ data: null })),
    };
    mockToast = { error: vi.fn(), success: vi.fn(), info: vi.fn() };

    TestBed.configureTestingModule({
      imports: [ResourcesPageComponent],
      providers: [
        provideRouter([]),
        { provide: Apollo, useValue: mockApollo },
        { provide: ToastService, useValue: mockToast },
      ],
    });

    const fixture = TestBed.createComponent(ResourcesPageComponent);
    fixture.detectChanges();

    if (overrides?.flushTimeout === undefined) {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    } else {
      await new Promise<void>((resolve) => setTimeout(resolve, overrides.flushTimeout));
    }
    return fixture;
  };

  const getStore = (fixture: Awaited<ReturnType<typeof setup>>) =>
    fixture.componentInstance['store'];

  afterEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('renders without errors', async () => {
    const fixture = await setup();
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('starts with loading false after initial load resolves', async () => {
    const fixture = await setup();
    expect(getStore(fixture).loading()).toBe(false);
  });

  it('populates allProjects from GraphQL', async () => {
    const fixture = await setup();
    expect(getStore(fixture).allProjects().length).toBeGreaterThan(0);
  });

  it('populates allEmployees after activating employees tab', async () => {
    const fixture = await setup();
    await getStore(fixture).loadTab('employees');
    await Promise.resolve();
    expect(getStore(fixture).allEmployees().length).toBeGreaterThan(0);
  });

  it('populates allClockItEntries after activating clock-it tab', async () => {
    const fixture = await setup();
    await getStore(fixture).loadTab('clock-it');
    await Promise.resolve();
    expect(getStore(fixture).allClockItEntries().length).toBeGreaterThan(0);
  });

  describe('clockItProjectOptions computed', () => {
    it('includes "All projects" as the first option', async () => {
      const fixture = await setup();
      const opts = getStore(fixture).clockItProjectOptions();
      expect(opts[0]).toEqual({ value: '', label: 'All projects' });
    });

    it('includes loaded projects as options', async () => {
      const fixture = await setup();
      const opts = getStore(fixture).clockItProjectOptions();
      expect(opts.some((o) => o.label === 'Acme App')).toBe(true);
    });
  });

  describe('filterProjectsByType()', () => {
    it('triggers a reload', async () => {
      const fixture = await setup();
      const callsBefore = mockApollo.query.mock.calls.length;
      await getStore(fixture).filterProjectsByType('Client');
      await Promise.resolve();
      expect(mockApollo.query.mock.calls.length).toBeGreaterThan(callsBefore);
    });
  });

  describe('filterClockItByProject()', () => {
    it('triggers a reload', async () => {
      const fixture = await setup();
      await getStore(fixture).loadTab('clock-it');
      const callsBefore = mockApollo.query.mock.calls.length;
      await getStore(fixture).filterClockItByProject('p-1');
      await Promise.resolve();
      expect(mockApollo.query.mock.calls.length).toBeGreaterThan(callsBefore);
    });
  });

  describe('filterClockItByPeriod()', () => {
    it('sets month/year and reloads when period provided', async () => {
      const fixture = await setup();
      await getStore(fixture).filterClockItByPeriod({ month: 3, year: 2025 });
      expect(getStore(fixture).clockItMonth()).toBe(3);
      expect(getStore(fixture).clockItYear()).toBe(2025);
    });

    it('clears month/year when period is null', async () => {
      const fixture = await setup();
      await getStore(fixture).filterClockItByPeriod(null);
      expect(getStore(fixture).clockItMonth()).toBeNull();
      expect(getStore(fixture).clockItYear()).toBeNull();
    });
  });

  describe('syncClockItData()', () => {
    it('syncs without a PI and never shows the old "No active PI" error', async () => {
      const fixture = await setup();
      mockApollo.query.mockReturnValue(
        of({ data: { ...defaultQueryData, piPeriods: { content: [] } } }),
      );
      mockApollo.mutate.mockReturnValue(of({ data: {} }));
      await getStore(fixture).syncClockItData();
      expect(mockToast.error).not.toHaveBeenCalledWith(
        'No active PI period found. Cannot sync Clock-IT data.',
      );
      expect(mockToast.success).toHaveBeenCalledWith('Clock-IT data synced successfully.');
    });

    it('shows success toast after successful sync', async () => {
      const fixture = await setup();
      mockApollo.mutate.mockReturnValue(of({ data: {} }));

      await getStore(fixture).syncClockItData();
      expect(mockToast.success).toHaveBeenCalledWith('Clock-IT data synced successfully.');
    });
  });

  describe('Clock-IT sync date range', () => {
    const variables = () => mockApollo.mutate.mock.calls[0][0].variables;

    it('has no range and is valid when no dates are picked', async () => {
      const page = (await setup()).componentInstance;
      expect(page['syncRange']()).toBeNull();
      expect(page['syncRangeInvalid']()).toBe(false);
    });

    it('formats both picked dates as yyyy-MM-dd', async () => {
      const page = (await setup()).componentInstance;
      page['syncFrom'].set(new Date(2026, 6, 8));
      page['syncTo'].set(new Date(2026, 7, 31));
      expect(page['syncRange']()).toEqual({ from: '2026-07-08', to: '2026-08-31' });
      expect(page['syncRangeInvalid']()).toBe(false);
    });

    it('is invalid when only one date is picked', async () => {
      const page = (await setup()).componentInstance;
      page['syncFrom'].set(new Date(2026, 6, 8));
      expect(page['syncRangeInvalid']()).toBe(true);
      expect(page['syncRangeHint']()).toContain('Pick both dates');
    });

    it('is invalid when the start date is after the end date', async () => {
      const page = (await setup()).componentInstance;
      page['syncFrom'].set(new Date(2026, 7, 31));
      page['syncTo'].set(new Date(2026, 6, 8));
      expect(page['syncRangeInvalid']()).toBe(true);
      expect(page['syncRangeHint']()).toContain('must not be after');
    });

    it('sends the picked dates to syncClockitEntries', async () => {
      const page = (await setup()).componentInstance;
      page['syncFrom'].set(new Date(2026, 6, 8));
      page['syncTo'].set(new Date(2026, 7, 31));
      page['syncClockIt']();
      await Promise.resolve();
      await Promise.resolve();
      expect(variables()).toEqual({ from: '2026-07-08', to: '2026-08-31' });
    });

    it('sends no arguments when no dates are picked', async () => {
      const page = (await setup()).componentInstance;
      page['syncClockIt']();
      await Promise.resolve();
      await Promise.resolve();
      expect(variables()).toBeUndefined();
    });
  });

  describe('employee country mapping', () => {
    it('maps backend country to the display value', async () => {
      const queryData = {
        ...defaultQueryData,
        employees: { content: [makeEmployee('e-1', 'Alice Boateng', 'RWANDA')] },
      } as unknown as typeof defaultQueryData;
      const fixture = await setup(queryData);
      await getStore(fixture).loadTab('employees');
      await Promise.resolve();
      await Promise.resolve();
      const emp = getStore(fixture)
        .allEmployees()
        .find((e) => e.id === 'e-1');
      expect(emp?.country).toBe('Rwanda');
    });
  });
});
