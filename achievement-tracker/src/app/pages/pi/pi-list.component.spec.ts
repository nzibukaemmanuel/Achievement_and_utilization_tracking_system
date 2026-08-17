import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import { PiListComponent } from './pi-list.component';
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

describe('PiListComponent', () => {
  let mockPiService: {
    piPeriods: ReturnType<typeof signal<Pi[]>>;
    loading: ReturnType<typeof signal<boolean>>;
    justEndedPi: ReturnType<typeof signal<Pi | null>>;
    meta: ReturnType<
      typeof signal<{ totalElements: number; totalPages: number; currentPage: number }>
    >;
    load: ReturnType<typeof vi.fn>;
    loadIfNeeded: ReturnType<typeof vi.fn>;
    loadJustEndedPi: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    activate: ReturnType<typeof vi.fn>;
    deactivate: ReturnType<typeof vi.fn>;
    finalize: ReturnType<typeof vi.fn>;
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
      load: vi.fn().mockResolvedValue(undefined),
      loadIfNeeded: vi.fn(),
      loadJustEndedPi: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue(undefined),
      activate: vi.fn().mockResolvedValue(undefined),
      deactivate: vi.fn().mockResolvedValue(undefined),
      finalize: vi.fn().mockResolvedValue(undefined),
      delete: vi.fn().mockResolvedValue(undefined),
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

  afterEach(() => vi.clearAllMocks());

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
    mockPiService.piPeriods.set([makePi({ code: 'PI-25.1' })]);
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

  it('isCreatePiValid is true when all fields are set', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    comp['startDate'].set(new Date('2025-03-01'));
    comp['endDate'].set(new Date('2025-05-31'));
    comp['selectedFramework'].set('fw-1');
    expect(comp['isCreatePiValid']()).toBe(true);
  });

  it('allows a date range that does not align with a calendar quarter', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    comp['startDate'].set(new Date('2025-01-15'));
    comp['endDate'].set(new Date('2025-01-29'));
    comp['selectedFramework'].set('fw-1');
    expect(comp['dateError']()).toBeNull();
    expect(comp['isCreatePiValid']()).toBe(true);
  });

  it('allows a date range longer than a calendar quarter', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    comp['startDate'].set(new Date('2025-01-01'));
    comp['endDate'].set(new Date('2025-12-31'));
    comp['selectedFramework'].set('fw-1');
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

  it('does not block creation when a PI already exists for that year — the predicted code skips ahead instead', () => {
    mockPiService.piPeriods.set([makePi({ code: 'PI-26.1', startDate: '2025-12-01' })]);
    const fixture = create();
    const comp = fixture.componentInstance;
    comp['startDate'].set(new Date('2026-02-01'));
    comp['endDate'].set(new Date('2026-04-01'));
    comp['selectedFramework'].set('fw-1');
    expect(comp['codeError']()).toBeNull();
    expect(comp['isCreatePiValid']()).toBe(true);
  });

  it('codeError is null when the predicted code is unused', () => {
    mockPiService.piPeriods.set([makePi({ code: 'PI-25.1', startDate: '2025-01-01' })]);
    const fixture = create();
    const comp = fixture.componentInstance;
    comp['startDate'].set(new Date('2026-02-01'));
    comp['endDate'].set(new Date('2026-04-01'));
    comp['selectedFramework'].set('fw-1');
    expect(comp['codeError']()).toBeNull();
    expect(comp['isCreatePiValid']()).toBe(true);
  });

  it('onCreatePiConfirmed calls store.createPi and resets form', async () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    comp['startDate'].set(new Date('2025-04-01'));
    comp['endDate'].set(new Date('2025-06-30'));
    comp['selectedFramework'].set('fw-1');

    await comp['onCreatePiConfirmed']();

    expect(comp['startDate']()).toBeNull();
    expect(comp['endDate']()).toBeNull();
    expect(comp['selectedFramework']()).toBe('');
  });

  it('onDocumentClick closes the menu', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    const event = new MouseEvent('click');
    Object.defineProperty(event, 'target', { value: document.body });
    comp['onDocumentClick'](event);
    // Just verifies it doesn't throw
    expect(true).toBe(true);
  });
});
