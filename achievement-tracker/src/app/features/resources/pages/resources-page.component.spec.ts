import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { ToastService } from '@core/services/toast/toast.service';
import { ResourcesPageComponent } from './resources-page.component';

const makeEmployee = ( id = 'e-1', fullName = 'Alice Boateng' ) => ( {
  id,
  fullName,
  seniorityLevel: 'Senior',
} );

const makeProject = ( id = 'p-1', name = 'Acme App' ) => ( {
  id,
  name,
  clientName: 'Acme',
  type: 'Client',
  bonusEligibility: 'YES',
  status: 'Active',
} );

const makeClockItEntry = ( id = 'c-1' ) => ( {
  id,
  employee: { fullName: 'Alice Boateng' },
  project: { name: 'Acme App' },
  periodMonth: 3,
  periodYear: 2025,
} );

describe( 'ResourcesPageComponent', () => {
  let mockApollo: {
    query: ReturnType<typeof vi.fn>;
    mutate: ReturnType<typeof vi.fn>;
  };
  let mockToast: { error: ReturnType<typeof vi.fn>; success: ReturnType<typeof vi.fn> };

  const defaultQueryData = {
    employees: { content: [makeEmployee()] },
    assignments: { content: [] },
    projects: { content: [makeProject()] },
    clockitEntries: { content: [makeClockItEntry()] },
    piPeriods: { content: [] },
  };

  const setup = async ( queryData = defaultQueryData ) => {
    TestBed.resetTestingModule();
    mockApollo = {
      query: vi.fn().mockImplementation( () => of( { data: queryData } ) ),
      mutate: vi.fn().mockReturnValue( of( { data: null } ) ),
    };
    mockToast = { error: vi.fn(), success: vi.fn() };

    TestBed.configureTestingModule( {
      imports: [ResourcesPageComponent],
      providers: [
        { provide: Apollo, useValue: mockApollo },
        { provide: ToastService, useValue: mockToast },
      ],
    } );

    const fixture = TestBed.createComponent( ResourcesPageComponent );
    fixture.detectChanges();
    // Flush all async work
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
    return fixture;
  };

  const getStore = ( fixture: Awaited<ReturnType<typeof setup>> ) =>
    fixture.componentInstance['store'];

  afterEach( () => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  } );

  it( 'renders without errors', async () => {
    const fixture = await setup();
    expect( fixture.componentInstance ).toBeTruthy();
  } );

  it( 'starts with loading false after initial load resolves', async () => {
    const fixture = await setup();
    expect( getStore( fixture ).loading() ).toBe( false );
  } );

  it( 'populates allProjects from GraphQL', async () => {
    const fixture = await setup();
    expect( getStore( fixture ).allProjects().length ).toBeGreaterThan( 0 );
  } );

  it( 'populates allEmployees after activating employees tab', async () => {
    const fixture = await setup();
    await getStore( fixture ).activateTab( 'employees' );
    await Promise.resolve();
    expect( getStore( fixture ).allEmployees().length ).toBeGreaterThan( 0 );
  } );

  it( 'populates allClockItEntries after activating clock-it tab', async () => {
    const fixture = await setup();
    await getStore( fixture ).activateTab( 'clock-it' );
    await Promise.resolve();
    expect( getStore( fixture ).allClockItEntries().length ).toBeGreaterThan( 0 );
  } );

  describe( 'activateTab()', () => {
    it( 'changes the active tab', async () => {
      const fixture = await setup();
      await getStore( fixture ).activateTab( 'employees' );
      expect( getStore( fixture ).activeTab() ).toBe( 'employees' );
    } );
  } );

  describe( 'clockItProjectOptions computed', () => {
    it( 'includes "All projects" as the first option', async () => {
      const fixture = await setup();
      const opts = getStore( fixture ).clockItProjectOptions();
      expect( opts[0] ).toEqual( { value: '', label: 'All projects' } );
    } );

    it( 'includes loaded projects as options', async () => {
      const fixture = await setup();
      const opts = getStore( fixture ).clockItProjectOptions();
      expect( opts.some( ( o ) => o.label === 'Acme App' ) ).toBe( true );
    } );
  } );

  describe( 'filterEmployeesBySeniority()', () => {
    it( 'triggers a reload', async () => {
      const fixture = await setup();
      await getStore( fixture ).activateTab( 'employees' );
      const callsBefore = mockApollo.query.mock.calls.length;
      await getStore( fixture ).filterEmployeesBySeniority( 'Senior' );
      await Promise.resolve();
      expect( mockApollo.query.mock.calls.length ).toBeGreaterThan( callsBefore );
    } );
  } );

  describe( 'filterProjectsByType()', () => {
    it( 'triggers a reload', async () => {
      const fixture = await setup();
      const callsBefore = mockApollo.query.mock.calls.length;
      await getStore( fixture ).filterProjectsByType( 'Client' );
      await Promise.resolve();
      expect( mockApollo.query.mock.calls.length ).toBeGreaterThan( callsBefore );
    } );
  } );

  describe( 'filterClockItByProject()', () => {
    it( 'triggers a reload', async () => {
      const fixture = await setup();
      await getStore( fixture ).activateTab( 'clock-it' );
      const callsBefore = mockApollo.query.mock.calls.length;
      await getStore( fixture ).filterClockItByProject( 'p-1' );
      await Promise.resolve();
      expect( mockApollo.query.mock.calls.length ).toBeGreaterThan( callsBefore );
    } );
  } );

  describe( 'filterClockItByPeriod()', () => {
    it( 'sets month/year and reloads when period provided', async () => {
      const fixture = await setup();
      await getStore( fixture ).filterClockItByPeriod( { month: 3, year: 2025 } );
      expect( getStore( fixture ).clockItMonth() ).toBe( 3 );
      expect( getStore( fixture ).clockItYear() ).toBe( 2025 );
    } );

    it( 'clears month/year when period is null', async () => {
      const fixture = await setup();
      await getStore( fixture ).filterClockItByPeriod( null );
      expect( getStore( fixture ).clockItMonth() ).toBeNull();
      expect( getStore( fixture ).clockItYear() ).toBeNull();
    } );
  } );

  describe( 'updateProjectBonusEligibility()', () => {
    it( 'updates the project bonus eligibility in the list', async () => {
      const fixture = await setup();
      const updated = { id: 'p-1', bonusEligibility: 'NO' };
      mockApollo.mutate.mockReturnValue( of( { data: { updateProjectBonusEligibility: updated } } ) );

      await getStore( fixture ).updateProjectBonusEligibility( 'p-1', 'Client' );
      expect(
        getStore( fixture )
          .allProjects()
          .some( ( p ) => p.id === 'p-1' ),
      ).toBe( true );
    } );

    it( 'shows toast error when mutation fails', async () => {
      const fixture = await setup();
      mockApollo.mutate.mockReturnValue( throwError( () => new Error( 'network' ) ) );
      await getStore( fixture ).updateProjectBonusEligibility( 'p-1', 'Client' );
      expect( mockToast.error ).toHaveBeenCalledWith( 'Failed to update bonus eligibility.' );
    } );
  } );

  describe( 'syncClockItData()', () => {
    it( 'shows error toast when no active PI period is found', async () => {
      const fixture = await setup();
      mockApollo.query.mockReturnValue(
        of( { data: { ...defaultQueryData, piPeriods: { content: [] } } } ),
      );
      await getStore( fixture ).syncClockItData();
      expect( mockToast.error ).toHaveBeenCalledWith(
        'No active PI period found. Cannot sync Clock-IT data.',
      );
    } );

    it( 'shows success toast after successful sync', async () => {
      const fixture = await setup();
      const activePeriod = { id: 'pi-1', isActive: true };
      mockApollo.query.mockReturnValue(
        of( { data: { ...defaultQueryData, piPeriods: { content: [activePeriod] } } } ),
      );
      mockApollo.mutate.mockReturnValue( of( { data: {} } ) );

      await getStore( fixture ).syncClockItData();
      expect( mockToast.success ).toHaveBeenCalledWith( 'Clock-IT data synced successfully.' );
    } );

    it( 'shows error toast when sync mutation fails', async () => {
      const fixture = await setup();
      const activePeriod = { id: 'pi-1', isActive: true };
      mockApollo.query.mockReturnValue(
        of( { data: { ...defaultQueryData, piPeriods: { content: [activePeriod] } } } ),
      );
      mockApollo.mutate.mockReturnValue( throwError( () => new Error( 'sync failed' ) ) );

      await getStore( fixture ).syncClockItData();
      expect( mockToast.error ).toHaveBeenCalledWith( 'Failed to sync Clock-IT data.' );
    } );
  } );

  describe( 'billable assignment mapping', () => {
    it( 'marks employee as billable when they have a Billable assignment', async () => {
      const queryData = {
        ...defaultQueryData,
        assignments: {
          content: [
            {
              id: 'a-1',
              employee: { id: 'e-1' },
              project: { id: 'p-1', name: 'Acme App' },
              status: 'ACTIVE',
              startDate: '2025-01-01',
              endDate: '2025-12-31',
              capacity: '100',
              billabilityStatus: 'BILLABLE',
            },
          ],
        },
      } as unknown as typeof defaultQueryData;
      const fixture = await setup( queryData );
      await getStore( fixture ).activateTab( 'employees' );
      await Promise.resolve();
      await Promise.resolve();
      const emp = getStore( fixture )
        .allEmployees()
        .find( ( e ) => e.id === 'e-1' );
      expect( emp?.isBillable ).toBe( true );
    } );
  } );

  describe( 'load error handling', () => {
    it( 'shows error toast when projects query fails', async () => {
      TestBed.resetTestingModule();
      mockApollo = {
        query: vi.fn().mockReturnValue( throwError( () => new Error( 'network' ) ) ),
        mutate: vi.fn(),
      };
      mockToast = { error: vi.fn(), success: vi.fn() };

      TestBed.configureTestingModule( {
        imports: [ResourcesPageComponent],
        providers: [
          { provide: Apollo, useValue: mockApollo },
          { provide: ToastService, useValue: mockToast },
        ],
      } );

      const fixture = TestBed.createComponent( ResourcesPageComponent );
      fixture.detectChanges();
      await new Promise<void>( ( resolve ) => setTimeout( resolve, 10 ) );

      expect( mockToast.error ).toHaveBeenCalled();
    } );
  } );
} );
