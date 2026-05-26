import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { PiPageComponent } from '@pi/pages/pi-page.component';
import { PiService } from '@pi/services/pi.service';
import { ScoringFrameworksService } from '@configurations/services/scoring-frameworks.service';
import { ToastService } from '@core/services/toast.service';
import type { Pi } from '@pi/types/pi.types';

const makePi = ( overrides: Partial<Pi> = {} ): Pi => ( {
  id: '1',
  code: 'PI-25.1',
  startDate: '2025-01-01',
  endDate: '2025-03-31',
  status: 'UPCOMING',
  ...overrides,
} );

describe( 'PiPageComponent', () => {
  let mockPiService: {
    piPeriods: ReturnType<typeof signal<Pi[]>>;
    loading: ReturnType<typeof signal<boolean>>;
    load: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    activate: ReturnType<typeof vi.fn>;
    deactivate: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
  };
  let mockFrameworksService: {
    frameworks: ReturnType<
      typeof signal<
        {
          id: string;
          name: string;
          status: string;
          createdAt: string;
          createdBy: string;
          weights: Record<string, number>;
        }[]
      >
    >;
    loading: ReturnType<typeof signal<boolean>>;
    load: ReturnType<typeof vi.fn>;
  };
  let mockToast: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };
  // Apollo mock is required by transitive deps
  const mockApollo = {
    query: vi.fn().mockReturnValue( of( { data: null } ) ),
    mutate: vi.fn().mockReturnValue( of( { data: null } ) ),
  };

  beforeEach( () => {
    mockPiService = {
      piPeriods: signal<Pi[]>( [] ),
      loading: signal( false ),
      load: vi.fn(),
      create: vi.fn().mockResolvedValue( undefined ),
      activate: vi.fn().mockResolvedValue( undefined ),
      deactivate: vi.fn().mockResolvedValue( undefined ),
      delete: vi.fn().mockResolvedValue( undefined ),
    };

    mockFrameworksService = {
      frameworks: signal( [] ),
      loading: signal( false ),
      load: vi.fn(),
    };

    mockToast = { success: vi.fn(), error: vi.fn() };

    TestBed.configureTestingModule( {
      imports: [ PiPageComponent ],
      providers: [
        provideRouter( [] ),
        { provide: Apollo, useValue: mockApollo },
        { provide: PiService, useValue: mockPiService },
        { provide: ScoringFrameworksService, useValue: mockFrameworksService },
        { provide: ToastService, useValue: mockToast },
      ],
    } );
  } );

  afterEach( () => {
    vi.clearAllMocks();
  } );

  const createFixture = () => {
    const fixture = TestBed.createComponent( PiPageComponent );
    fixture.detectChanges();
    return fixture;
  };

  it( 'renders the Program Increments heading', () => {
    const fixture = createFixture();
    expect( fixture.nativeElement.querySelector( 'h1' )?.textContent ).toContain( 'Program Increments' );
  } );

  it( 'clicking the Create PI button opens the create modal (DOM interaction)', () => {
    const fixture = createFixture();
    const el: HTMLElement = fixture.nativeElement;
    const btn = el.querySelector( 'auts-button button' ) as HTMLButtonElement;
    const comp = fixture.componentInstance as unknown as {
      showCreateModal: ReturnType<typeof import( '@angular/core' ).signal<boolean>>;
    };
    if ( btn ) {
      btn.click();
      fixture.detectChanges();
    }
    expect( comp.showCreateModal() ).toBe( true );
  } );

  it( 'shows empty state when no PI periods exist', () => {
    mockPiService.piPeriods.set( [] );
    const fixture = createFixture();
    const el: HTMLElement = fixture.nativeElement;
    expect( el.querySelector( 'auts-empty-state' ) ).toBeTruthy();
    expect( el.querySelector( 'auts-table' ) ).toBeFalsy();
  } );

  it( 'renders the table when PI periods exist', () => {
    mockPiService.piPeriods.set( [ makePi() ] );
    const fixture = createFixture();
    const el: HTMLElement = fixture.nativeElement;
    expect( el.querySelector( 'auts-table' ) ).toBeTruthy();
    expect( el.querySelector( 'auts-empty-state' ) ).toBeFalsy();
  } );

  it( 'opens create modal when openCreateModal() is called', () => {
    const fixture = createFixture();
    const el: HTMLElement = fixture.nativeElement;
    const component = fixture.componentInstance as unknown as {
      showCreateModal: ReturnType<typeof import( '@angular/core' ).signal<boolean>>;
      openCreateModal: () => void;
    };

    // Modal should not be rendered initially
    expect( el.querySelector( 'auts-create-pi-modal' ) ).toBeFalsy();

    component.openCreateModal();
    fixture.detectChanges();

    expect( el.querySelector( 'auts-create-pi-modal' ) ).toBeTruthy();
  } );

  it( 'closes create modal when cancelled event fires', () => {
    mockPiService.piPeriods.set( [] );
    const fixture = createFixture();
    const component = fixture.componentInstance as unknown as {
      showCreateModal: ReturnType<typeof signal<boolean>>;
      closeCreateModal: () => void;
    };

    // Open the modal first
    component.showCreateModal.set( true );
    fixture.detectChanges();

    expect( fixture.nativeElement.querySelector( 'auts-create-pi-modal' ) ).toBeTruthy();

    // Close it
    component.closeCreateModal();
    fixture.detectChanges();

    expect( fixture.nativeElement.querySelector( 'auts-create-pi-modal' ) ).toBeFalsy();
  } );

  it( 'calls piService.create and shows success toast on confirmed', async () => {
    const fixture = createFixture();
    const component = fixture.componentInstance as unknown as {
      onCreateConfirmed: ( input: unknown ) => Promise<void>;
    };

    const input = {
      name: 'PI-25.2',
      startDate: new Date( '2025-04-01' ),
      endDate: new Date( '2025-06-30' ),
      scoringFrameworkId: '5',
    };

    await component.onCreateConfirmed( input );

    expect( mockPiService.create ).toHaveBeenCalledWith( input );
    expect( mockToast.success ).toHaveBeenCalledWith( 'PI created successfully' );
  } );

  it( 'shows error toast when piService.create throws', async () => {
    mockPiService.create.mockRejectedValue( new Error( 'API error' ) );
    const fixture = createFixture();
    const component = fixture.componentInstance as unknown as {
      onCreateConfirmed: ( input: unknown ) => Promise<void>;
    };

    await component.onCreateConfirmed( {
      name: 'PI-25.2',
      startDate: new Date(),
      endDate: new Date(),
      scoringFrameworkId: '',
    } );

    expect( mockToast.error ).toHaveBeenCalledWith( 'PI creation failed' );
  } );

  it( 'filters PIs by search query (case insensitive)', () => {
    mockPiService.piPeriods.set( [
      makePi( { id: '1', code: 'PI-25.1' } ),
      makePi( { id: '2', code: 'PI-26.1' } ),
    ] );

    const fixture = createFixture();
    const component = fixture.componentInstance as unknown as {
      onSearchChange: ( q: string ) => void;
      filteredPis: () => Pi[];
    };

    component.onSearchChange( 'pi-26' );
    fixture.detectChanges();

    expect( component.filteredPis() ).toHaveLength( 1 );
    expect( component.filteredPis()[ 0 ]?.code ).toBe( 'PI-26.1' );
  } );

  it( 'filters PIs by status', () => {
    mockPiService.piPeriods.set( [
      makePi( { id: '1', status: 'ACTIVE' } ),
      makePi( { id: '2', status: 'UPCOMING' } ),
    ] );

    const fixture = createFixture();
    const component = fixture.componentInstance as unknown as {
      onStatusFilterChange: ( s: string ) => void;
      filteredPis: () => Pi[];
    };

    component.onStatusFilterChange( 'ACTIVE' );
    fixture.detectChanges();

    expect( component.filteredPis() ).toHaveLength( 1 );
    expect( component.filteredPis()[ 0 ]?.status ).toBe( 'ACTIVE' );
  } );

  it( 'shows all PIs when status filter is cleared', () => {
    mockPiService.piPeriods.set( [
      makePi( { id: '1', status: 'ACTIVE' } ),
      makePi( { id: '2', status: 'UPCOMING' } ),
    ] );

    const fixture = createFixture();
    const component = fixture.componentInstance as unknown as {
      onStatusFilterChange: ( s: string ) => void;
      filteredPis: () => Pi[];
    };

    component.onStatusFilterChange( 'ACTIVE' );
    component.onStatusFilterChange( '' );
    fixture.detectChanges();

    expect( component.filteredPis() ).toHaveLength( 2 );
  } );

  it( 'exposes framework options derived from the frameworks service', () => {
    mockFrameworksService.frameworks.set( [
      { id: 'fw-1', name: 'Std', status: 'Active', createdAt: '', createdBy: '', weights: {} },
    ] );

    const fixture = createFixture();
    const component = fixture.componentInstance as unknown as {
      frameworkOptions: () => { value: string; label: string }[];
    };

    fixture.detectChanges();
    expect( component.frameworkOptions() ).toEqual( [ { value: 'fw-1', label: 'Std' } ] );
  } );

  describe( 'onMenuToggle()', () => {
    it( 'sets the openMenuId to the provided id', () => {
      const fixture = createFixture();
      const component = fixture.componentInstance as unknown as {
        openMenuId: ReturnType<typeof signal<string | null>>;
        onMenuToggle: ( id: string ) => void;
      };
      component.onMenuToggle( 'pi-1' );
      expect( component.openMenuId() ).toBe( 'pi-1' );
    } );

    it( 'closes the menu when toggled with the same id', () => {
      const fixture = createFixture();
      const component = fixture.componentInstance as unknown as {
        openMenuId: ReturnType<typeof signal<string | null>>;
        onMenuToggle: ( id: string ) => void;
      };
      component.openMenuId.set( 'pi-1' );
      component.onMenuToggle( 'pi-1' );
      expect( component.openMenuId() ).toBeNull();
    } );
  } );

  describe( 'onMenuClose()', () => {
    it( 'sets openMenuId to null', () => {
      const fixture = createFixture();
      const component = fixture.componentInstance as unknown as {
        openMenuId: ReturnType<typeof signal<string | null>>;
        onMenuClose: () => void;
      };
      component.openMenuId.set( 'pi-1' );
      component.onMenuClose();
      expect( component.openMenuId() ).toBeNull();
    } );
  } );

  describe( 'rowActions handlers', () => {
    it( 'activate handler calls piService.activate and shows success toast', async () => {
      const pi = makePi( { id: '1', code: 'PI-25.1', status: 'UPCOMING' } );
      mockPiService.piPeriods.set( [ pi ] );
      const fixture = createFixture();
      const component = fixture.componentInstance as unknown as {
        rowActions: {
          label: string;
          handler: ( pi: Pi ) => Promise<void>;
          show?: ( pi: Pi ) => boolean;
        }[];
      };

      const activateAction = component.rowActions.find( ( a ) => a.label === 'Activate' )!;
      await activateAction.handler( pi );
      expect( mockPiService.activate ).toHaveBeenCalledWith( '1' );
      expect( mockToast.success ).toHaveBeenCalledWith( 'PI-25.1 activated successfully.' );
    } );

    it( 'activate handler shows error toast when activate throws', async () => {
      mockPiService.activate.mockRejectedValue( new Error( 'fail' ) );
      const pi = makePi( { id: '1', code: 'PI-25.1', status: 'UPCOMING' } );
      const fixture = createFixture();
      const component = fixture.componentInstance as unknown as {
        rowActions: { label: string; handler: ( pi: Pi ) => Promise<void> }[];
      };

      const action = component.rowActions.find( ( a ) => a.label === 'Activate' )!;
      await action.handler( pi );
      expect( mockToast.error ).toHaveBeenCalledWith( 'Failed to activate PI-25.1.' );
    } );

    it( 'deactivate handler calls piService.deactivate and shows success toast', async () => {
      const pi = makePi( { id: '1', code: 'PI-25.1', status: 'ACTIVE' } );
      mockPiService.piPeriods.set( [ pi ] );
      const fixture = createFixture();
      const component = fixture.componentInstance as unknown as {
        rowActions: { label: string; handler: ( pi: Pi ) => Promise<void> }[];
      };

      const action = component.rowActions.find( ( a ) => a.label === 'Deactivate' )!;
      await action.handler( pi );
      expect( mockPiService.deactivate ).toHaveBeenCalledWith( '1' );
      expect( mockToast.success ).toHaveBeenCalledWith( 'PI-25.1 deactivated successfully.' );
    } );

    it( 'deactivate handler shows error toast when deactivate throws', async () => {
      mockPiService.deactivate.mockRejectedValue( new Error( 'fail' ) );
      const pi = makePi( { id: '1', code: 'PI-25.1', status: 'ACTIVE' } );
      const fixture = createFixture();
      const component = fixture.componentInstance as unknown as {
        rowActions: { label: string; handler: ( pi: Pi ) => Promise<void> }[];
      };

      const action = component.rowActions.find( ( a ) => a.label === 'Deactivate' )!;
      await action.handler( pi );
      expect( mockToast.error ).toHaveBeenCalledWith( 'Failed to deactivate PI-25.1.' );
    } );

    it( 'delete handler calls piService.delete and shows success toast', async () => {
      const pi = makePi( { id: '1', code: 'PI-25.1' } );
      const fixture = createFixture();
      const component = fixture.componentInstance as unknown as {
        rowActions: { label: string; handler: ( pi: Pi ) => Promise<void> }[];
      };

      const action = component.rowActions.find( ( a ) => a.label === 'Delete' )!;
      await action.handler( pi );
      expect( mockPiService.delete ).toHaveBeenCalledWith( '1' );
      expect( mockToast.success ).toHaveBeenCalledWith( 'PI-25.1 deleted successfully.' );
    } );

    it( 'delete handler shows error toast when delete throws', async () => {
      mockPiService.delete.mockRejectedValue( new Error( 'fail' ) );
      const pi = makePi( { id: '1', code: 'PI-25.1' } );
      const fixture = createFixture();
      const component = fixture.componentInstance as unknown as {
        rowActions: { label: string; handler: ( pi: Pi ) => Promise<void> }[];
      };

      const action = component.rowActions.find( ( a ) => a.label === 'Delete' )!;
      await action.handler( pi );
      expect( mockToast.error ).toHaveBeenCalledWith( 'Failed to delete PI-25.1.' );
    } );

    it( 'activate show() returns true only for UPCOMING status', () => {
      const fixture = createFixture();
      const component = fixture.componentInstance as unknown as {
        rowActions: { label: string; show?: ( pi: Pi ) => boolean }[];
      };

      const action = component.rowActions.find( ( a ) => a.label === 'Activate' )!;
      expect( action.show?.( makePi( { status: 'UPCOMING' } ) ) ).toBe( true );
      expect( action.show?.( makePi( { status: 'ACTIVE' } ) ) ).toBe( false );
    } );

    it( 'deactivate show() returns true only for ACTIVE status', () => {
      const fixture = createFixture();
      const component = fixture.componentInstance as unknown as {
        rowActions: { label: string; show?: ( pi: Pi ) => boolean }[];
      };

      const action = component.rowActions.find( ( a ) => a.label === 'Deactivate' )!;
      expect( action.show?.( makePi( { status: 'ACTIVE' } ) ) ).toBe( true );
      expect( action.show?.( makePi( { status: 'UPCOMING' } ) ) ).toBe( false );
    } );
  } );

  describe( 'statusConfig', () => {
    it( 'maps ACTIVE status to "Active" label', () => {
      const fixture = createFixture();
      const component = fixture.componentInstance as unknown as {
        statusConfig: { value: ( pi: Pi ) => string };
      };
      expect( component.statusConfig.value( makePi( { status: 'ACTIVE' } ) ) ).toBe( 'Active' );
    } );

    it( 'maps UPCOMING status to "Upcoming" label', () => {
      const fixture = createFixture();
      const component = fixture.componentInstance as unknown as {
        statusConfig: { value: ( pi: Pi ) => string };
      };
      expect( component.statusConfig.value( makePi( { status: 'UPCOMING' } ) ) ).toBe( 'Upcoming' );
    } );

    it( 'falls back to the raw status for unmapped values', () => {
      const fixture = createFixture();
      const component = fixture.componentInstance as unknown as {
        statusConfig: { value: ( pi: Pi ) => string };
      };
      expect( component.statusConfig.value( makePi( { status: 'CUSTOM' as Pi[ 'status' ] } ) ) ).toBe(
        'CUSTOM',
      );
    } );
  } );
} );
