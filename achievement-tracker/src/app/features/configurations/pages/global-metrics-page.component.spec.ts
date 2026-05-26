import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { Apollo } from 'apollo-angular';
import { GlobalMetricsPageComponent } from './global-metrics-page.component';
import { AvailableMetricsService } from '@configurations/services/available-metrics.service';
import { INITIAL_GLOBAL_METRICS } from '@configurations/data/global-metrics.data';
import { signal } from '@angular/core';

const flushPromises = () => new Promise<void>( ( r ) => setTimeout( r, 0 ) );

describe( 'GlobalMetricsPageComponent', () => {
  const apolloMock = {
    query: vi.fn().mockReturnValue(
      of( {
        data: {
          allPerformanceMetrics: {
            content: INITIAL_GLOBAL_METRICS.map( ( m ) => ( {
              id: m.id,
              name: m.name,
              isActive: m.status === 'Active',
            } ) ),
            meta: { totalElements: 6, totalPages: 1, currentPage: 0 },
          },
        },
        loading: false,
      } ),
    ),
    mutate: vi.fn().mockReturnValue( of( { data: null } ) ),
  };

  beforeEach( () => {
    vi.clearAllMocks();
    apolloMock.query.mockReturnValue(
      of( {
        data: {
          allPerformanceMetrics: {
            content: INITIAL_GLOBAL_METRICS.map( ( m ) => ( {
              id: m.id,
              name: m.name,
              isActive: m.status === 'Active',
            } ) ),
            meta: { totalElements: 6, totalPages: 1, currentPage: 0 },
          },
        },
        loading: false,
      } ),
    );

    TestBed.configureTestingModule( {
      imports: [ GlobalMetricsPageComponent ],
      providers: [
        provideRouter( [] ),
        { provide: Apollo, useValue: apolloMock },
        {
          provide: AvailableMetricsService,
          useValue: { metrics: signal( [] ), add: vi.fn() },
        },
      ],
    } );
  } );

  const create = async () => {
    const fixture = TestBed.createComponent( GlobalMetricsPageComponent );
    fixture.detectChanges();
    await flushPromises();
    fixture.detectChanges();
    return fixture;
  };

  it( 'renders the page heading "Global Metrics"', async () => {
    const fixture = await create();
    const heading = fixture.nativeElement.querySelector( 'h1' ) as HTMLHeadingElement;
    expect( heading.textContent?.trim() ).toBe( 'Global Metrics' );
  } );

  it( 'exposes an accessible label for the search input', async () => {
    const fixture = await create();
    const input = fixture.nativeElement.querySelector( '#search-global-metrics' ) as HTMLInputElement;
    const label = fixture.nativeElement.querySelector(
      'label[for="search-global-metrics"]',
    ) as HTMLLabelElement;
    expect( input.placeholder ).toBe( 'Search by metric name' );
    expect( label.classList ).toContain( 'sr-only' );
  } );

  it( 'renders the table with Performance Metrics, Status, and Actions columns', async () => {
    const fixture = await create();
    const headers = fixture.nativeElement.querySelectorAll(
      'th',
    ) as NodeListOf<HTMLTableCellElement>;
    const texts = Array.from( headers ).map( ( h ) => h.textContent?.trim() );
    expect( texts ).toEqual( [ 'Performance Metrics', 'Status', 'Actions' ] );
  } );

  it( 'renders a row for each global metric', async () => {
    const fixture = await create();
    const rows = fixture.nativeElement.querySelectorAll(
      'tbody tr',
    ) as NodeListOf<HTMLTableRowElement>;
    expect( rows.length ).toBe( 6 );
  } );

  it( 'renders the correct metric names', async () => {
    const fixture = await create();
    const cells = fixture.nativeElement.querySelectorAll(
      'tbody td:first-child',
    ) as NodeListOf<HTMLTableCellElement>;
    const names = Array.from( cells ).map( ( c ) => c.textContent?.trim() );
    expect( names ).toEqual( [
      'PI Objective',
      'Operational Stability',
      'Stakeholder Satisfaction',
      'SonarQube Reports',
      'Security Rating',
      'AI Usage',
    ] );
  } );

  it( 'renders Active and Deactivated status badges correctly', async () => {
    const fixture = await create();
    const statusCells = fixture.nativeElement.querySelectorAll(
      'tbody td:nth-child(2)',
    ) as NodeListOf<HTMLTableCellElement>;
    const statuses = Array.from( statusCells ).map( ( td ) =>
      td.querySelector( 'span' )?.textContent?.trim(),
    );
    expect( statuses ).toEqual( [ 'Active', 'Active', 'Active', 'Active', 'Deactivated', 'Active' ] );
  } );

  it( 'shows the filter dropdown button with default label "Filter by Status"', async () => {
    const fixture = await create();
    const button = fixture.nativeElement.querySelector(
      '[aria-haspopup="listbox"]',
    ) as HTMLButtonElement;
    expect( button.querySelector( 'span' )?.textContent?.trim() ).toBe( 'Filter by Status' );
  } );

  it( 'opens the status filter dropdown when its button is clicked', async () => {
    const fixture = await create();
    const button = fixture.nativeElement.querySelector(
      '[aria-haspopup="listbox"]',
    ) as HTMLButtonElement;

    button.click();
    fixture.detectChanges();

    const menu = fixture.nativeElement.querySelector( '[role="menu"]' ) as HTMLElement;
    expect( menu ).toBeTruthy();
    const items = menu.querySelectorAll( '[role="menuitem"]' ) as NodeListOf<HTMLButtonElement>;
    expect( items.length ).toBe( 3 );
    expect( items[ 0 ].textContent?.trim() ).toBe( 'All' );
    expect( items[ 1 ].textContent?.trim() ).toBe( 'Active' );
    expect( items[ 2 ].textContent?.trim() ).toBe( 'Deactivated' );
  } );

  it( 'updates the filter label when a status option is selected', async () => {
    const fixture = await create();
    const filterButton = fixture.nativeElement.querySelector(
      '[aria-haspopup="listbox"]',
    ) as HTMLButtonElement;

    filterButton.click();
    fixture.detectChanges();

    const activeItem = fixture.nativeElement.querySelectorAll(
      '[role="menuitem"]',
    )[ 1 ] as HTMLButtonElement;
    activeItem.click();
    fixture.detectChanges();

    expect( filterButton.querySelector( 'span' )?.textContent?.trim() ).toBe( 'Active' );
  } );

  it( 'opens and closes the row actions menu', async () => {
    const fixture = await create();
    const actionButton = fixture.nativeElement.querySelector(
      '[aria-haspopup="menu"]',
    ) as HTMLButtonElement;

    actionButton.click();
    fixture.detectChanges();

    const menu = fixture.nativeElement.querySelector( '[role="menu"]' ) as HTMLElement;
    expect( menu ).toBeTruthy();

    actionButton.click();
    fixture.detectChanges();

    expect( fixture.nativeElement.querySelector( '[role="menu"]' ) ).toBeNull();
  } );

  it( 'renders the breadcrumb with a link back to /configurations', async () => {
    const fixture = await create();
    const link = fixture.nativeElement.querySelector(
      'nav[aria-label="Breadcrumb"] a',
    ) as HTMLAnchorElement;
    expect( link.textContent?.trim() ).toBe( 'Configurations' );
  } );

  // ─── onSearch ─────────────────────────────────────────────────────────────

  it( 'onSearch() updates searchQuery', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance as unknown as {
      searchQuery: ReturnType<typeof signal<string>>;
      onSearch: ( v: string ) => void;
    };
    comp.onSearch( 'PI' );
    expect( comp.searchQuery() ).toBe( 'PI' );
  } );

  it( 'filteredMetrics filters by search query (case-insensitive)', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance as unknown as {
      onSearch: ( v: string ) => void;
      filteredMetrics: () => { name: string }[];
    };
    comp.onSearch( 'pi objective' );
    expect( comp.filteredMetrics() ).toHaveLength( 1 );
    expect( comp.filteredMetrics()[ 0 ]?.name ).toBe( 'PI Objective' );
  } );

  // ─── onStatusFilter ───────────────────────────────────────────────────────

  it( 'onStatusFilter() updates selectedStatus', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance as unknown as {
      selectedStatus: ReturnType<typeof signal<string>>;
      onStatusFilter: ( v: string ) => void;
    };
    comp.onStatusFilter( 'Active' );
    expect( comp.selectedStatus() ).toBe( 'Active' );
  } );

  it( 'filteredMetrics filters by status', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance as unknown as {
      onStatusFilter: ( v: string ) => void;
      filteredMetrics: () => { status: string }[];
    };
    comp.onStatusFilter( 'Deactivated' );
    expect( comp.filteredMetrics().every( ( m ) => m.status === 'Deactivated' ) ).toBe( true );
  } );

  // ─── createMetric / showAddModal ──────────────────────────────────────────

  it( 'createMetric() sets showAddModal to true', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance as unknown as {
      showAddModal: ReturnType<typeof signal<boolean>>;
      createMetric: () => void;
    };
    comp.createMetric();
    expect( comp.showAddModal() ).toBe( true );
  } );

  // ─── onAddMetric ──────────────────────────────────────────────────────────

  it( 'onAddMetric() creates a metric and hides modal on success', async () => {
    const created = { id: 'new-1', name: 'New Metric', isActive: true };
    apolloMock.mutate.mockReturnValue( of( { data: { createPerformanceMetric: created } } ) );
    const fixture = await create();
    const comp = fixture.componentInstance as unknown as {
      showAddModal: ReturnType<typeof signal<boolean>>;
      metrics: ReturnType<typeof signal<{ id: string; name: string; status: string }[]>>;
      onAddMetric: ( name: string ) => Promise<void>;
    };
    await comp.onAddMetric( 'New Metric' );
    expect( comp.showAddModal() ).toBe( false );
    expect( comp.metrics().some( ( m ) => m.name === 'New Metric' ) ).toBe( true );
  } );

  it( 'onAddMetric() shows error toast on failure', async () => {
    apolloMock.mutate.mockReturnValue( {
      subscribe: ( obs: { error: ( e: Error ) => void } ) => obs.error( new Error( 'fail' ) ),
    } );
    const mockToast = { success: vi.fn(), error: vi.fn() };
    TestBed.resetTestingModule();
    TestBed.configureTestingModule( {
      imports: [ GlobalMetricsPageComponent ],
      providers: [
        provideRouter( [] ),
        { provide: Apollo, useValue: apolloMock },
        {
          provide: AvailableMetricsService,
          useValue: { metrics: signal( [] ), add: vi.fn() },
        },
        {
          provide: ( await import( '@core/services/toast.service' ) ).ToastService,
          useValue: mockToast,
        },
      ],
    } );
    const fixture2 = TestBed.createComponent( GlobalMetricsPageComponent );
    fixture2.detectChanges();
    await flushPromises();
    const comp = fixture2.componentInstance as unknown as {
      onAddMetric: ( name: string ) => Promise<void>;
    };
    await comp.onAddMetric( 'Bad' );
    expect( mockToast.error ).toHaveBeenCalledWith( 'Failed to create metric.' );
  } );

  // ─── toggleMenu / closeMenu ───────────────────────────────────────────────

  it( 'toggleMenu() opens the menu for a metric id', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance as unknown as {
      openMenuId: ReturnType<typeof signal<string | null>>;
      toggleMenu: ( id: string ) => void;
    };
    comp.toggleMenu( 'm-1' );
    expect( comp.openMenuId() ).toBe( 'm-1' );
  } );

  it( 'toggleMenu() closes the menu when toggled with the same id', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance as unknown as {
      openMenuId: ReturnType<typeof signal<string | null>>;
      toggleMenu: ( id: string ) => void;
    };
    comp.openMenuId.set( 'm-1' );
    comp.toggleMenu( 'm-1' );
    expect( comp.openMenuId() ).toBeNull();
  } );

  it( 'closeMenu() sets openMenuId to null', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance as unknown as {
      openMenuId: ReturnType<typeof signal<string | null>>;
      closeMenu: () => void;
    };
    comp.openMenuId.set( 'm-1' );
    comp.closeMenu();
    expect( comp.openMenuId() ).toBeNull();
  } );

  // ─── updateMetricName ─────────────────────────────────────────────────────

  it( 'updateMetricName() updates the name of a metric in the list', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance as unknown as {
      metrics: ReturnType<typeof signal<{ id: string; name: string }[]>>;
      updateMetricName: ( id: string, value: string ) => void;
    };
    const firstId = comp.metrics()[ 0 ]!.id;
    comp.updateMetricName( firstId, 'Renamed Metric' );
    expect( comp.metrics().find( ( m ) => m.id === firstId )?.name ).toBe( 'Renamed Metric' );
  } );

  // ─── commitMetric ─────────────────────────────────────────────────────────

  it( 'commitMetric() does nothing when editingRowId is null', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance as unknown as {
      editingRowId: ReturnType<typeof signal<string | null>>;
      commitMetric: () => Promise<void>;
    };
    comp.editingRowId.set( null );
    await comp.commitMetric();
    expect( comp.editingRowId() ).toBeNull();
    expect( apolloMock.mutate ).not.toHaveBeenCalled();
  } );

  it( 'commitMetric() saves the updated metric on success', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance as unknown as {
      metrics: ReturnType<typeof signal<{ id: string; name: string; status: string }[]>>;
      editingRowId: ReturnType<typeof signal<string | null>>;
      commitMetric: () => Promise<void>;
    };
    const firstMetric = comp.metrics()[ 0 ]!;
    apolloMock.mutate.mockReturnValue(
      of( {
        data: {
          updatePerformanceMetric: { id: firstMetric.id, name: firstMetric.name, isActive: true },
        },
      } ),
    );
    comp.editingRowId.set( firstMetric.id );
    await comp.commitMetric();
    expect( comp.editingRowId() ).toBeNull();
  } );

  // ─── rowActions (deactivate) ──────────────────────────────────────────────

  it( 'rowActions Deactivate handler calls deactivate mutation', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance as unknown as {
      metrics: ReturnType<typeof signal<{ id: string; name: string; status: string }[]>>;
      rowActions: {
        label: string;
        handler: ( m: { id: string; name: string; status: string } ) => Promise<void>;
        show?: ( m: { id: string; name: string; status: string } ) => boolean;
      }[];
    };
    const activeMetric = comp.metrics().find( ( m ) => m.status === 'Active' )!;
    apolloMock.mutate.mockReturnValue(
      of( {
        data: {
          deactivatePerformanceMetric: {
            id: activeMetric.id,
            name: activeMetric.name,
            isActive: false,
          },
        },
      } ),
    );
    const action = comp.rowActions.find( ( a ) => a.label === 'Deactivate' )!;
    await action.handler( activeMetric );
    expect( apolloMock.mutate ).toHaveBeenCalled();
  } );

  it( 'rowActions Deactivate show() returns true only for Active', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance as unknown as {
      rowActions: { label: string; show?: ( m: { status: string } ) => boolean }[];
    };
    const action = comp.rowActions.find( ( a ) => a.label === 'Deactivate' )!;
    expect( action.show?.( { status: 'Active' } ) ).toBe( true );
    expect( action.show?.( { status: 'Deactivated' } ) ).toBe( false );
  } );

  // ─── statusConfig ─────────────────────────────────────────────────────────

  it( 'statusConfig.value() returns the status of a metric', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance as unknown as {
      statusConfig: { value: ( m: { status: string } ) => string };
    };
    expect( comp.statusConfig.value( { status: 'Active' } ) ).toBe( 'Active' );
    expect( comp.statusConfig.value( { status: 'Deactivated' } ) ).toBe( 'Deactivated' );
  } );

  // ─── onDocumentClick ─────────────────────────────────────────────────────

  it( 'onDocumentClick() closes open menu when clicking outside [data-dropdown]', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance as unknown as {
      openMenuId: ReturnType<typeof signal<string | null>>;
    };
    comp.openMenuId.set( 'm-1' );
    const outside = document.createElement( 'div' );
    document.body.appendChild( outside );
    outside.dispatchEvent( new MouseEvent( 'click', { bubbles: true } ) );
    fixture.detectChanges();
    expect( comp.openMenuId() ).toBeNull();
    outside.remove();
  } );

  // ─── loadMetrics error ────────────────────────────────────────────────────

  it( 'shows error toast when loadMetrics fails', async () => {
    const mockToast = { success: vi.fn(), error: vi.fn() };
    TestBed.resetTestingModule();
    const failingApollo = {
      query: vi.fn().mockReturnValue( {
        subscribe: ( obs: { error: ( e: Error ) => void } ) => obs.error( new Error( 'net' ) ),
      } ),
      mutate: vi.fn(),
    };
    TestBed.configureTestingModule( {
      imports: [ GlobalMetricsPageComponent ],
      providers: [
        provideRouter( [] ),
        { provide: Apollo, useValue: failingApollo },
        {
          provide: AvailableMetricsService,
          useValue: { metrics: signal( [] ), add: vi.fn() },
        },
        {
          provide: ( await import( '@core/services/toast.service' ) ).ToastService,
          useValue: mockToast,
        },
      ],
    } );
    const fixture2 = TestBed.createComponent( GlobalMetricsPageComponent );
    fixture2.detectChanges();
    await flushPromises();
    expect( mockToast.error ).toHaveBeenCalledWith( 'Failed to load metrics.' );
  } );
} );
