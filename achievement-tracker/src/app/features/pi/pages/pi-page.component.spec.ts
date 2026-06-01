import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { signal } from '@angular/core';
import { patchState } from '@ngrx/signals';
import { unprotected } from '@ngrx/signals/testing';
import { Apollo } from 'apollo-angular';
import { PiPageComponent } from '@pi/pages/pi-page.component';
import { PiService } from '@core/services/pi/pi.service';
import { ScoringFrameworksService } from '@core/services/configurations/scoring-frameworks.service';
import { ToastService } from '@core/services/toast/toast.service';
import type { Pi } from '@core/types/pi.types';

const makePi = (overrides: Partial<Pi> = {}): Pi => ({
  id: '1',
  code: 'PI-25.1',
  startDate: '2025-01-01',
  endDate: '2025-03-31',
  status: 'UPCOMING',
  ...overrides,
});

describe('PiPageComponent', () => {
  let mockPiService: {
    piPeriods: ReturnType<typeof signal<Pi[]>>;
    loading: ReturnType<typeof signal<boolean>>;
    meta: ReturnType<
      typeof signal<{ totalElements: number; totalPages: number; currentPage: number }>
    >;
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
    query: vi.fn().mockReturnValue(of({ data: null })),
    mutate: vi.fn().mockReturnValue(of({ data: null })),
  };

  beforeEach(() => {
    mockPiService = {
      piPeriods: signal<Pi[]>([]),
      loading: signal(false),
      meta: signal({ totalElements: 0, totalPages: 1, currentPage: 0 }),
      load: vi.fn(),
      create: vi.fn().mockResolvedValue(undefined),
      activate: vi.fn().mockResolvedValue(undefined),
      deactivate: vi.fn().mockResolvedValue(undefined),
      delete: vi.fn().mockResolvedValue(undefined),
    };

    mockFrameworksService = {
      frameworks: signal([]),
      loading: signal(false),
      load: vi.fn(),
    };

    mockToast = { success: vi.fn(), error: vi.fn() };

    TestBed.configureTestingModule({
      imports: [PiPageComponent],
      providers: [
        provideRouter([]),
        { provide: Apollo, useValue: mockApollo },
        { provide: PiService, useValue: mockPiService },
        { provide: ScoringFrameworksService, useValue: mockFrameworksService },
        { provide: ToastService, useValue: mockToast },
      ],
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  const createFixture = () => {
    const fixture = TestBed.createComponent(PiPageComponent);
    fixture.detectChanges();
    return fixture;
  };

  const getStore = (fixture: ReturnType<typeof createFixture>) =>
    fixture.componentInstance['store'];

  it('renders the Program Increments heading', () => {
    const fixture = createFixture();
    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain('Program Increments');
  });

  it('clicking the Create PI button opens the create modal (DOM interaction)', () => {
    const fixture = createFixture();
    const el: HTMLElement = fixture.nativeElement;
    const btn = el.querySelector('auts-button button') as HTMLButtonElement;
    if (btn) {
      btn.click();
      fixture.detectChanges();
    }
    expect(getStore(fixture).showCreateModal()).toBe(true);
  });

  it('shows empty state when no PI periods exist', () => {
    mockPiService.piPeriods.set([]);
    const fixture = createFixture();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('auts-empty-state')).toBeTruthy();
    expect(el.querySelector('auts-table')).toBeFalsy();
  });

  it('renders the table when PI periods exist', () => {
    mockPiService.piPeriods.set([makePi()]);
    const fixture = createFixture();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('auts-table')).toBeTruthy();
    expect(el.querySelector('auts-empty-state')).toBeFalsy();
  });

  it('opens create modal when openCreateModal() is called', () => {
    const fixture = createFixture();
    const el: HTMLElement = fixture.nativeElement;
    const s = getStore(fixture);

    // Modal should not be rendered initially
    expect(el.querySelector('auts-add-modal')).toBeFalsy();

    s.openCreateModal();
    fixture.detectChanges();

    expect(el.querySelector('auts-add-modal')).toBeTruthy();
  });

  it('closes create modal when cancelled event fires', () => {
    mockPiService.piPeriods.set([]);
    const fixture = createFixture();
    const s = getStore(fixture);

    // Open the modal first
    patchState(unprotected(s), { showCreateModal: true });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('auts-add-modal')).toBeTruthy();

    // Close it
    s.closeCreateModal();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('auts-add-modal')).toBeFalsy();
  });

  it('calls piService.create and shows success toast on confirmed', async () => {
    const fixture = createFixture();
    const s = getStore(fixture);

    const input = {
      name: 'PI-25.2',
      startDate: new Date('2025-04-01'),
      endDate: new Date('2025-06-30'),
      scoringFrameworkId: '5',
    };

    await s.createPi(input);

    expect(mockPiService.create).toHaveBeenCalledWith(input);
    expect(mockToast.success).toHaveBeenCalledWith('PI created successfully');
  });

  it('shows error toast when piService.create throws', async () => {
    mockPiService.create.mockRejectedValue(new Error('API error'));
    const fixture = createFixture();
    const s = getStore(fixture);

    await s.createPi({
      startDate: new Date(),
      endDate: new Date(),
      scoringFrameworkId: '',
    });

    expect(mockToast.error).toHaveBeenCalledWith('PI creation failed');
  });

  it('filters PIs by search query (case insensitive)', async () => {
    const allPis = [makePi({ id: '1', code: 'PI-25.1' }), makePi({ id: '2', code: 'PI-26.1' })];
    mockPiService.piPeriods.set(allPis);
    mockPiService.load.mockImplementation((params?: { name?: string }) => {
      const name = params?.name;
      mockPiService.piPeriods.set(
        name ? allPis.filter((p) => p.code.toLowerCase().includes(name.toLowerCase())) : allPis,
      );
    });

    const fixture = createFixture();
    const s = getStore(fixture);

    await s.search('pi-26');
    fixture.detectChanges();

    expect(s.piPeriods()).toHaveLength(1);
    expect(s.piPeriods()[0]?.code).toBe('PI-26.1');
  });

  it('filters PIs by status', async () => {
    const allPis = [makePi({ id: '1', status: 'ACTIVE' }), makePi({ id: '2', status: 'UPCOMING' })];
    mockPiService.piPeriods.set(allPis);
    mockPiService.load.mockImplementation((params?: { status?: string }) => {
      const status = params?.status;
      mockPiService.piPeriods.set(status ? allPis.filter((p) => p.status === status) : allPis);
    });

    const fixture = createFixture();
    const s = getStore(fixture);

    await s.filterByStatus('ACTIVE');
    fixture.detectChanges();

    expect(s.piPeriods()).toHaveLength(1);
    expect(s.piPeriods()[0]?.status).toBe('ACTIVE');
  });

  it('shows all PIs when status filter is cleared', async () => {
    const allPis = [makePi({ id: '1', status: 'ACTIVE' }), makePi({ id: '2', status: 'UPCOMING' })];
    mockPiService.piPeriods.set(allPis);
    mockPiService.load.mockImplementation((params?: { status?: string }) => {
      const status = params?.status;
      mockPiService.piPeriods.set(status ? allPis.filter((p) => p.status === status) : allPis);
    });

    const fixture = createFixture();
    const s = getStore(fixture);

    await s.filterByStatus('ACTIVE');
    await s.filterByStatus('');
    fixture.detectChanges();

    expect(s.piPeriods()).toHaveLength(2);
  });

  it('exposes framework options derived from the frameworks service', () => {
    mockFrameworksService.frameworks.set([
      { id: 'fw-1', name: 'Std', status: 'Active', createdAt: '', createdBy: '', weights: {} },
    ]);

    const fixture = createFixture();
    const s = getStore(fixture);

    fixture.detectChanges();
    expect(s.frameworkOptions()).toEqual([{ value: 'fw-1', label: 'Std' }]);
  });

  describe('onMenuToggle()', () => {
    it('sets the openMenuId to the provided id', () => {
      const fixture = createFixture();
      const s = getStore(fixture);
      s.toggleMenu('pi-1');
      expect(s.openMenuId()).toBe('pi-1');
    });

    it('closes the menu when toggled with the same id', () => {
      const fixture = createFixture();
      const s = getStore(fixture);
      patchState(unprotected(s), { openMenuId: 'pi-1' });
      s.toggleMenu('pi-1');
      expect(s.openMenuId()).toBeNull();
    });
  });

  describe('onMenuClose()', () => {
    it('sets openMenuId to null', () => {
      const fixture = createFixture();
      const s = getStore(fixture);
      patchState(unprotected(s), { openMenuId: 'pi-1' });
      s.closeMenu();
      expect(s.openMenuId()).toBeNull();
    });
  });

  describe('rowActions handlers', () => {
    it('activate handler calls piService.activate and shows success toast', async () => {
      const pi = makePi({ id: '1', code: 'PI-25.1', status: 'UPCOMING' });
      mockPiService.piPeriods.set([pi]);
      const fixture = createFixture();
      const comp = fixture.componentInstance;

      const activateAction = comp['rowActions'].find((a) => a.label === 'Activate')!;
      await activateAction.handler(pi);
      expect(mockPiService.activate).toHaveBeenCalledWith('1');
      expect(mockToast.success).toHaveBeenCalledWith('PI-25.1 activated successfully.');
    });

    it('activate handler shows error toast when activate throws', async () => {
      mockPiService.activate.mockRejectedValue(new Error('fail'));
      const pi = makePi({ id: '1', code: 'PI-25.1', status: 'UPCOMING' });
      const fixture = createFixture();
      const comp = fixture.componentInstance;

      const action = comp['rowActions'].find((a) => a.label === 'Activate')!;
      await action.handler(pi);
      expect(mockToast.error).toHaveBeenCalledWith('Failed to activate PI-25.1.');
    });

    it('deactivate handler calls piService.deactivate and shows success toast', async () => {
      const pi = makePi({ id: '1', code: 'PI-25.1', status: 'ACTIVE' });
      mockPiService.piPeriods.set([pi]);
      const fixture = createFixture();
      const comp = fixture.componentInstance;

      const action = comp['rowActions'].find((a) => a.label === 'Deactivate')!;
      await action.handler(pi);
      expect(mockPiService.deactivate).toHaveBeenCalledWith('1');
      expect(mockToast.success).toHaveBeenCalledWith('PI-25.1 deactivated successfully.');
    });

    it('deactivate handler shows error toast when deactivate throws', async () => {
      mockPiService.deactivate.mockRejectedValue(new Error('fail'));
      const pi = makePi({ id: '1', code: 'PI-25.1', status: 'ACTIVE' });
      const fixture = createFixture();
      const comp = fixture.componentInstance;

      const action = comp['rowActions'].find((a) => a.label === 'Deactivate')!;
      await action.handler(pi);
      expect(mockToast.error).toHaveBeenCalledWith('Failed to deactivate PI-25.1.');
    });

    it('delete handler calls piService.delete and shows success toast', async () => {
      const pi = makePi({ id: '1', code: 'PI-25.1' });
      const fixture = createFixture();
      const comp = fixture.componentInstance;

      const action = comp['rowActions'].find((a) => a.label === 'Delete')!;
      action.handler(pi);
      await getStore(fixture).confirmDelete();
      expect(mockPiService.delete).toHaveBeenCalledWith('1');
      expect(mockToast.success).toHaveBeenCalledWith('PI-25.1 deleted successfully.');
    });

    it('activate show() returns true only for UPCOMING status', () => {
      const fixture = createFixture();
      const comp = fixture.componentInstance;

      const action = comp['rowActions'].find((a) => a.label === 'Activate')!;
      expect(action.show?.(makePi({ status: 'UPCOMING' }))).toBe(true);
      expect(action.show?.(makePi({ status: 'ACTIVE' }))).toBe(false);
    });

    it('deactivate show() returns true only for ACTIVE status', () => {
      const fixture = createFixture();
      const comp = fixture.componentInstance;

      const action = comp['rowActions'].find((a) => a.label === 'Deactivate')!;
      expect(action.show?.(makePi({ status: 'ACTIVE' }))).toBe(true);
      expect(action.show?.(makePi({ status: 'UPCOMING' }))).toBe(false);
    });
  });

  describe('statusConfig', () => {
    it('maps ACTIVE status to "Active" label', () => {
      const fixture = createFixture();
      const comp = fixture.componentInstance;
      expect(comp['statusConfig'].value(makePi({ status: 'ACTIVE' }))).toBe('Active');
    });

    it('maps UPCOMING status to "Upcoming" label', () => {
      const fixture = createFixture();
      const comp = fixture.componentInstance;
      expect(comp['statusConfig'].value(makePi({ status: 'UPCOMING' }))).toBe('Upcoming');
    });

    it('falls back to the raw status for unmapped values', () => {
      const fixture = createFixture();
      const comp = fixture.componentInstance;
      expect(comp['statusConfig'].value(makePi({ status: 'CUSTOM' as Pi['status'] }))).toBe(
        'CUSTOM',
      );
    });
  });
});
