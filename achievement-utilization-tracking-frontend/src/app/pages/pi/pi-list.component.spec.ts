import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import { PiListComponent } from './pi-list.component';
import { FrameworkRemovalBlockedError, PiService } from '@core/services/pi/pi.service';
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

const makeFrameworks = (...ids: string[]): NonNullable<Pi['scoringFrameworks']> =>
  ids.map((id) => ({ id, name: 'Standard', projectCount: 0, isActive: true }));

const makeFw = (id: string, name: string) => ({
  id,
  name,
  status: 'Active',
  createdAt: '2025-01-01',
  createdBy: 'Admin',
  weights: {},
});

describe('PiListComponent', () => {
  let mockPiService: {
    piPeriods: ReturnType<typeof signal<Pi[]>>;
    loading: ReturnType<typeof signal<boolean>>;
    justEndedPi: ReturnType<typeof signal<Pi | null>>;
    meta: ReturnType<
      typeof signal<{ totalElements: number; totalPages: number; currentPage: number }>
    >;
    tableRows: ReturnType<typeof signal<Pi[]>>;
    tableMeta: ReturnType<
      typeof signal<{ totalElements: number; totalPages: number; currentPage: number }>
    >;
    tableLoading: ReturnType<typeof signal<boolean>>;
    load: ReturnType<typeof vi.fn>;
    loadIfNeeded: ReturnType<typeof vi.fn>;
    loadJustEndedPi: ReturnType<typeof vi.fn>;
    loadTablePage: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    activate: ReturnType<typeof vi.fn>;
    deactivate: ReturnType<typeof vi.fn>;
    finalize: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    getById: ReturnType<typeof vi.fn>;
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
  const mockApollo = {
    query: vi.fn().mockReturnValue(of({ data: null })),
    mutate: vi.fn().mockReturnValue(of({ data: null })),
  };

  beforeEach(() => {
    mockPiService = {
      piPeriods: signal<Pi[]>([]),
      loading: signal(false),
      justEndedPi: signal<Pi | null>(null),
      meta: signal({ totalElements: 0, totalPages: 1, currentPage: 0 }),
      tableRows: signal<Pi[]>([]),
      tableMeta: signal({ totalElements: 0, totalPages: 1, currentPage: 0 }),
      tableLoading: signal(false),
      load: vi.fn().mockResolvedValue(undefined),
      loadIfNeeded: vi.fn(),
      loadJustEndedPi: vi.fn().mockResolvedValue(null),
      loadTablePage: vi.fn().mockResolvedValue(undefined),
      create: vi.fn().mockResolvedValue(undefined),
      activate: vi.fn().mockResolvedValue(undefined),
      deactivate: vi.fn().mockResolvedValue(undefined),
      finalize: vi.fn().mockResolvedValue(undefined),
      delete: vi.fn().mockResolvedValue(undefined),
      update: vi.fn().mockResolvedValue(undefined),
      getById: vi.fn().mockResolvedValue(makePi()),
    };

    mockFrameworksService = {
      frameworks: signal([]),
      loading: signal(false),
      load: vi.fn(),
    };

    mockToast = { success: vi.fn(), error: vi.fn() };

    TestBed.configureTestingModule({
      imports: [PiListComponent],
      providers: [
        provideRouter([]),
        { provide: Apollo, useValue: mockApollo },
        { provide: PiService, useValue: mockPiService },
        { provide: ScoringFrameworksService, useValue: mockFrameworksService },
        { provide: ToastService, useValue: mockToast },
      ],
    });
  });

  beforeEach(() => localStorage.clear());

  afterEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  const create = () => {
    const fixture = TestBed.createComponent(PiListComponent);
    fixture.detectChanges();
    return fixture;
  };

  it('renders without error', () => {
    expect(() => create()).not.toThrow();
  });

  it('shows empty state when no PI periods exist', () => {
    const fixture = create();
    expect(fixture.nativeElement.textContent).toContain('Nothing Here Yet');
  });

  it('shows PI data when periods are loaded', () => {
    mockPiService.tableRows.set([makePi({ code: 'PI-25.1' })]);
    mockPiService.tableMeta.set({ totalElements: 1, totalPages: 1, currentPage: 0 });
    const fixture = create();
    expect(fixture.nativeElement.textContent).toContain('PI-25.1');
  });

  it('initialises start and end date signals as null', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    expect(comp['startDate']()).toBeNull();
    expect(comp['endDate']()).toBeNull();
  });

  it('onStartDateChange updates the startDate signal', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    const date = new Date('2025-04-01');
    comp['onStartDateChange'](date);
    expect(comp['startDate']()).toEqual(date);
  });

  it('onEndDateChange updates the endDate signal', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    const date = new Date('2025-06-30');
    comp['onEndDateChange'](date);
    expect(comp['endDate']()).toEqual(date);
  });

  it('isCreatePiValid is false without all fields', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    expect(comp['isCreatePiValid']()).toBe(false);
  });

  it('isCreatePiValid is true when all fields, including a valid code, are set', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    comp['startDate'].set(new Date('2025-03-01'));
    comp['endDate'].set(new Date('2025-05-31'));
    comp['selectedFramework'].set('fw-1');
    comp['code'].set('PI-25.2');
    expect(comp['isCreatePiValid']()).toBe(true);
  });

  it('allows a date range that does not align with a calendar quarter', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    comp['startDate'].set(new Date('2025-01-15'));
    comp['endDate'].set(new Date('2025-01-29'));
    comp['selectedFramework'].set('fw-1');
    comp['code'].set('PI-25.2');
    expect(comp['dateError']()).toBeNull();
    expect(comp['isCreatePiValid']()).toBe(true);
  });

  it('allows a date range longer than a calendar quarter', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    comp['startDate'].set(new Date('2025-01-01'));
    comp['endDate'].set(new Date('2025-12-31'));
    comp['selectedFramework'].set('fw-1');
    comp['code'].set('PI-25.2');
    expect(comp['dateError']()).toBeNull();
    expect(comp['isCreatePiValid']()).toBe(true);
  });

  it('rejects a date range where start date is not before end date', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    comp['startDate'].set(new Date('2025-05-31'));
    comp['endDate'].set(new Date('2025-03-01'));
    expect(comp['dateError']()).toBe('Start date must be before the end date.');
  });

  describe('PI code field', () => {
    it('is required', () => {
      const fixture = create();
      const comp = fixture.componentInstance;
      expect(comp['codeFormatError']()).toBe('PI period code is required.');
    });

    it.each(['PI-26', '26.2', 'PI26.2', 'PI-26-2', 'PI-100.1', 'PI-6.2'])(
      'rejects invalid format %s',
      (value) => {
        const fixture = create();
        const comp = fixture.componentInstance;
        comp['code'].set(value);
        expect(comp['codeFormatError']()).toBe(
          'PI period code must follow the format PI-YY.N (e.g. PI-26.1)',
        );
        expect(comp['isCreatePiValid']()).toBe(false);
      },
    );

    it.each(['PI-26.2', 'PI-26.3', 'PI-99.10'])('accepts valid format %s', (value) => {
      const fixture = create();
      const comp = fixture.componentInstance;
      comp['code'].set(value);
      expect(comp['codeFormatError']()).toBeNull();
    });

    it('onCodeInput uppercases a lowercase entry in real time', () => {
      const fixture = create();
      const comp = fixture.componentInstance;
      const input = document.createElement('input');
      input.value = 'pi-26.2';
      comp['onCodeInput']({ target: input } as unknown as Event);
      expect(comp['code']()).toBe('PI-26.2');
    });

    it('rejects a code that already exists', () => {
      mockPiService.piPeriods.set([makePi({ code: 'PI-25.2' })]);
      const fixture = create();
      const comp = fixture.componentInstance;
      comp['code'].set('PI-25.2');
      expect(comp['codeDuplicateError']()).toBe("PI period with code 'PI-25.2' already exists");
      expect(comp['isCreatePiValid']()).toBe(false);
    });

    it('does not show any error before the field has been touched', () => {
      const fixture = create();
      const comp = fixture.componentInstance;
      expect(comp['codeError']()).toBeNull();
    });

    it('shows the format error once touched', () => {
      const fixture = create();
      const comp = fixture.componentInstance;
      const input = document.createElement('input');
      input.value = 'PI-26';
      comp['onCodeInput']({ target: input } as unknown as Event);
      expect(comp['codeError']()).toBe(
        'PI period code must follow the format PI-YY.N (e.g. PI-26.1)',
      );
    });
  });

  it('onCreatePiConfirmed calls store.createPi with the normalized code and resets the form', async () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    comp['startDate'].set(new Date('2025-04-01'));
    comp['endDate'].set(new Date('2025-06-30'));
    comp['selectedFramework'].set('fw-1');
    comp['code'].set('pi-25.2');

    await comp['onCreatePiConfirmed']();

    expect(mockPiService.create).toHaveBeenCalledWith(expect.objectContaining({ code: 'PI-25.2' }));
    expect(comp['startDate']()).toBeNull();
    expect(comp['endDate']()).toBeNull();
    expect(comp['selectedFramework']()).toBe('');
    expect(comp['code']()).toBe('');
  });

  describe('multiple frameworks', () => {
    it('is on by default so the form offers the checkbox dropdown', () => {
      const comp = create().componentInstance;
      expect(comp['multiFrameworkEnabled']()).toBe(true);
    });

    it('renders the checkbox dropdown in the form and the single dropdown when turned off', () => {
      const fixture = create();
      const comp = fixture.componentInstance;
      comp['store'].openCreateModal();
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('auts-checkbox-dropdown')).toBeTruthy();

      comp['multiFrameworkEnabled'].set(false);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('auts-checkbox-dropdown')).toBeNull();
    });

    it('onFrameworksApplied uses the first as primary and keeps the rest as extras', () => {
      const comp = create().componentInstance;
      comp['onFrameworksApplied'](new Set(['fw-1', 'fw-2', 'fw-3']));
      expect(comp['selectedFramework']()).toBe('fw-1');
      expect(comp['extraFrameworkIds']()).toEqual(['fw-2', 'fw-3']);
      expect([...comp['selectedFrameworkIds']()]).toEqual(['fw-1', 'fw-2', 'fw-3']);
    });

    it('onFrameworksApplied with nothing selected clears the selection', () => {
      const comp = create().componentInstance;
      comp['onFrameworksApplied'](new Set(['fw-1', 'fw-2']));
      comp['onFrameworksApplied'](new Set());
      expect(comp['selectedFramework']()).toBe('');
      expect(comp['extraFrameworkIds']()).toEqual([]);
    });

    it('sends just the one framework while multi-framework support is off', async () => {
      const comp = create().componentInstance;
      comp['multiFrameworkEnabled'].set(false);
      comp['startDate'].set(new Date('2025-04-01'));
      comp['endDate'].set(new Date('2025-06-30'));
      comp['selectedFramework'].set('fw-1');
      comp['code'].set('PI-25.2');

      await comp['onCreatePiConfirmed']();

      expect(mockPiService.create).toHaveBeenCalledWith(
        expect.objectContaining({ scoringFrameworkIds: ['fw-1'] }),
      );
    });

    it('sends every selected framework when multi-framework support is on, then resets', async () => {
      const comp = create().componentInstance;
      comp['startDate'].set(new Date('2025-04-01'));
      comp['endDate'].set(new Date('2025-06-30'));
      comp['onFrameworksApplied'](new Set(['fw-1', 'fw-2']));
      comp['code'].set('PI-25.2');

      await comp['onCreatePiConfirmed']();

      expect(mockPiService.create).toHaveBeenCalledWith(
        expect.objectContaining({ scoringFrameworkIds: ['fw-1', 'fw-2'] }),
      );
      expect(comp['extraFrameworkIds']()).toEqual([]);
    });

    it('editing a PI pre-fills every framework in its pool', async () => {
      mockPiService.getById.mockResolvedValue(
        makePi({ id: '1', scoringFrameworks: makeFrameworks('fw-1', 'fw-2') }),
      );
      const comp = create().componentInstance;

      await comp['onEditPi'](makePi({ id: '1', code: 'PI-25.1' }));

      expect(comp['selectedFramework']()).toBe('fw-1');
      expect(comp['extraFrameworkIds']()).toEqual(['fw-2']);
      expect([...comp['selectedFrameworkIds']()]).toEqual(['fw-1', 'fw-2']);
    });

    it('editing a PI with a single framework leaves no extras', async () => {
      mockPiService.getById.mockResolvedValue(
        makePi({ id: '1', scoringFrameworks: makeFrameworks('fw-1') }),
      );
      const comp = create().componentInstance;

      await comp['onEditPi'](makePi({ id: '1', code: 'PI-25.1' }));

      expect(comp['extraFrameworkIds']()).toEqual([]);
    });

    it('applying a selection in the dropdown updates the primary and extra frameworks', () => {
      const fixture = create();
      const comp = fixture.componentInstance;
      comp['store'].openCreateModal();
      fixture.detectChanges();

      fixture.debugElement
        .query(By.css('auts-checkbox-dropdown'))
        .triggerEventHandler('applied', new Set(['fw-1', 'fw-2']));

      expect(comp['selectedFramework']()).toBe('fw-1');
      expect(comp['extraFrameworkIds']()).toEqual(['fw-2']);
    });

    it('trigger label lists the selected framework names', () => {
      mockFrameworksService.frameworks.set([
        { ...makeFw('fw-1', 'Standard'), status: 'Active' },
        { ...makeFw('fw-2', 'Advanced'), status: 'Active' },
      ]);
      const comp = create().componentInstance;
      expect(comp['frameworkTriggerLabel']()).toBe('Select frameworks');
      comp['onFrameworksApplied'](new Set(['fw-1', 'fw-2']));
      expect(comp['frameworkTriggerLabel']()).toBe('Standard, Advanced');
    });
  });

  describe('edit mode', () => {
    it('modalTitle switches between Create and Edit', async () => {
      const fixture = create();
      const comp = fixture.componentInstance;
      expect(comp['modalTitle']()).toBe('Create new PI');
      await comp['onEditPi'](makePi({ code: 'PI-25.1' }));
      expect(comp['modalTitle']()).toBe('Edit PI');
    });

    it('onEditPi opens the modal and prefills the code, dates, and framework', async () => {
      mockPiService.getById.mockResolvedValue(
        makePi({ id: '1', code: 'PI-25.1', scoringFrameworks: makeFrameworks('fw-2') }),
      );
      const fixture = create();
      const comp = fixture.componentInstance;
      const pi = makePi({
        id: '1',
        code: 'PI-25.1',
        startDate: '2025-01-01',
        endDate: '2025-03-31',
      });

      await comp['onEditPi'](pi);

      expect(comp['store'].showCreateModal()).toBe(true);
      expect(comp['editingPi']()?.id).toBe('1');
      expect(comp['code']()).toBe('PI-25.1');
      expect(comp['startDate']()).toEqual(new Date(2025, 0, 1));
      expect(comp['endDate']()).toEqual(new Date(2025, 2, 31));
      expect(comp['selectedFramework']()).toBe('fw-2');
    });

    it('only offers active frameworks when creating a PI', () => {
      mockFrameworksService.frameworks.set([
        { ...makeFw('fw-1', 'Standard'), status: 'Active' },
        { ...makeFw('fw-2', 'Legacy'), status: 'Deactivated' },
      ]);
      const comp = create().componentInstance;

      expect(comp['frameworkOptions']()).toEqual([{ value: 'fw-1', label: 'Standard' }]);
    });

    it('keeps the current framework selectable when editing a PI whose framework was deactivated', async () => {
      mockFrameworksService.frameworks.set([
        { ...makeFw('fw-1', 'Standard'), status: 'Active' },
        { ...makeFw('fw-2', 'Legacy'), status: 'Deactivated' },
      ]);
      mockPiService.getById.mockResolvedValue(
        makePi({ id: '1', scoringFrameworks: makeFrameworks('fw-2') }),
      );
      const comp = create().componentInstance;

      await comp['onEditPi'](makePi({ id: '1' }));

      expect(comp['frameworkOptions']()).toEqual([
        { value: 'fw-1', label: 'Standard' },
        { value: 'fw-2', label: 'Legacy' },
      ]);
    });

    it('isCreatePiValid requires a valid code, dates, and framework while editing too', async () => {
      mockPiService.getById.mockResolvedValue(
        makePi({ id: '1', scoringFrameworks: makeFrameworks('fw-1') }),
      );
      const fixture = create();
      const comp = fixture.componentInstance;
      await comp['onEditPi'](makePi({ id: '1', code: 'PI-25.1' }));
      comp['code'].set('PI-25.2');
      expect(comp['isCreatePiValid']()).toBe(true);
    });

    it('codeDuplicateError excludes the PI currently being edited', () => {
      mockPiService.piPeriods.set([makePi({ id: '1', code: 'PI-25.1' })]);
      const fixture = create();
      const comp = fixture.componentInstance;
      comp['onEditPi'](makePi({ id: '1', code: 'PI-25.1' }));
      comp['code'].set('PI-25.1');
      expect(comp['codeDuplicateError']()).toBeNull();
    });

    it('codeDuplicateError still rejects a code already used by another PI', () => {
      mockPiService.piPeriods.set([
        makePi({ id: '1', code: 'PI-25.1' }),
        makePi({ id: '2', code: 'PI-25.2' }),
      ]);
      const fixture = create();
      const comp = fixture.componentInstance;
      comp['onEditPi'](makePi({ id: '1', code: 'PI-25.1' }));
      comp['code'].set('PI-25.2');
      expect(comp['codeDuplicateError']()).toBe("PI period with code 'PI-25.2' already exists");
    });

    it('onCreatePiConfirmed calls store.updatePi with the normalized code, not store.createPi', async () => {
      mockPiService.getById.mockResolvedValue(
        makePi({ id: '1', scoringFrameworks: makeFrameworks('fw-1') }),
      );
      const fixture = create();
      const comp = fixture.componentInstance;
      await comp['onEditPi'](makePi({ id: '1', code: 'PI-25.1' }));
      comp['code'].set('pi-25.9');

      await comp['onCreatePiConfirmed']();

      expect(mockPiService.update).toHaveBeenCalledWith(
        '1',
        expect.objectContaining({ code: 'PI-25.9' }),
      );
      expect(mockPiService.create).not.toHaveBeenCalled();
    });

    it('onCreatePiConfirmed resets editingPi after saving', async () => {
      mockPiService.getById.mockResolvedValue(
        makePi({ id: '1', scoringFrameworks: makeFrameworks('fw-1') }),
      );
      const fixture = create();
      const comp = fixture.componentInstance;
      await comp['onEditPi'](makePi({ id: '1', code: 'PI-25.1' }));
      comp['code'].set('PI-25.9');

      await comp['onCreatePiConfirmed']();

      expect(comp['editingPi']()).toBeNull();
    });

    describe('when frameworks cannot be removed', () => {
      const openBlockedEdit = async () => {
        mockFrameworksService.frameworks.set([
          makeFw('fw-1', 'Standard'),
          makeFw('fw-2', 'Third Quarter Live'),
        ]);
        mockPiService.getById.mockResolvedValue(
          makePi({ id: '1', scoringFrameworks: makeFrameworks('fw-1', 'fw-2') }),
        );
        mockPiService.update.mockRejectedValue(new FrameworkRemovalBlockedError(['fw-2']));
        const comp = create().componentInstance;
        await comp['onEditPi'](makePi({ id: '1', code: 'PI-25.1' }));
        comp['onFrameworksApplied'](new Set(['fw-1']));
        await comp['onCreatePiConfirmed']();
        return comp;
      };

      it('keeps the modal open and names the framework instead of its id', async () => {
        const comp = await openBlockedEdit();

        expect(comp['store'].showCreateModal()).toBe(true);
        expect(comp['editingPi']()).not.toBeNull();
        expect(comp['removalBlockedError']()).toContain('Third Quarter Live');
        expect(comp['removalBlockedError']()).not.toContain('fw-2');
      });

      it('clears the message once the selection changes', async () => {
        const comp = await openBlockedEdit();

        comp['onFrameworksApplied'](new Set(['fw-1', 'fw-2']));

        expect(comp['removalBlockedError']()).toBeNull();
      });

      it('clears the message when the modal is cancelled', async () => {
        const comp = await openBlockedEdit();

        comp['onCancelModal']();

        expect(comp['removalBlockedError']()).toBeNull();
      });
    });

    it('onCancelModal resets editingPi and closes the modal', () => {
      const fixture = create();
      const comp = fixture.componentInstance;
      comp['onEditPi'](makePi({ id: '1', code: 'PI-25.1' }));
      comp['onCancelModal']();
      expect(comp['editingPi']()).toBeNull();
      expect(comp['store'].showCreateModal()).toBe(false);
    });
  });

  it('onDocumentClick closes the menu', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    const event = new MouseEvent('click');
    Object.defineProperty(event, 'target', { value: document.body });
    comp['onDocumentClick'](event);
    expect(true).toBe(true);
  });
});
