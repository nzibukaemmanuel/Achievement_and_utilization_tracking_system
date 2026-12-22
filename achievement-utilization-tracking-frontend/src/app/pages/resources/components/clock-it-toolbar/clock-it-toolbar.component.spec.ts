import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ClockItToolbarComponent } from './clock-it-toolbar.component';

describe('ClockItToolbarComponent', () => {
  let fixture: ComponentFixture<ClockItToolbarComponent>;
  let component: ClockItToolbarComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ClockItToolbarComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ClockItToolbarComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render the search input', () => {
    const searchInput = fixture.nativeElement.querySelector(
      'input[placeholder="Search by name or project"]',
    );
    expect(searchInput).toBeTruthy();
  });

  it('should emit searchChange when the search input changes', () => {
    vi.useFakeTimers();
    let emittedValue: string | undefined;
    component.searchChange.subscribe((value: string) => (emittedValue = value));

    const searchInput = fixture.nativeElement.querySelector('input');
    searchInput.value = 'Anna';
    searchInput.dispatchEvent(new Event('input'));
    vi.advanceTimersByTime(300);
    vi.useRealTimers();

    expect(emittedValue).toBe('Anna');
  });

  it('should render the date picker with Select period placeholder', () => {
    const datePicker = fixture.nativeElement.querySelector('auts-date-picker');
    expect(datePicker).toBeTruthy();
  });

  it('should emit periodChange when a date is selected', () => {
    let emittedPeriod: string | undefined;
    component.periodChange.subscribe((period: string) => (emittedPeriod = period));

    component.periodChange.emit('May-2025');

    expect(emittedPeriod).toBe('May-2025');
  });

  it('should render the last synced date when provided', () => {
    fixture.componentRef.setInput('lastSyncedDate', '29 May 2026');
    fixture.detectChanges();

    const content = fixture.nativeElement.textContent;
    expect(content).toContain('29 May 2026');
  });

  describe('sync status', () => {
    it('shows no status or error when no outcome is known', () => {
      expect(fixture.nativeElement.querySelector('[data-testid="sync-status"]')).toBeNull();
      expect(fixture.nativeElement.querySelector('[data-testid="sync-error"]')).toBeNull();
    });

    it('shows the Success status without an error for a successful sync', () => {
      fixture.componentRef.setInput('lastSyncedDate', '29 May 2026');
      fixture.componentRef.setInput('syncStatus', {
        status: 'SUCCESS',
        label: 'Success',
        error: null,
      });
      fixture.detectChanges();

      const status = fixture.nativeElement.querySelector('[data-testid="sync-status"]');
      expect(status.textContent).toContain('Success');
      expect(fixture.nativeElement.textContent).toContain('29 May 2026');
      expect(fixture.nativeElement.querySelector('[data-testid="sync-error"]')).toBeNull();
    });

    it('shows the Failed status and the error message for a failed sync', () => {
      fixture.componentRef.setInput('syncStatus', {
        status: 'FAILED',
        label: 'Failed',
        error: 'Could not reach the Clock-IT service.',
      });
      fixture.detectChanges();

      const status = fixture.nativeElement.querySelector('[data-testid="sync-status"]');
      expect(status.textContent).toContain('Failed');
      const error = fixture.nativeElement.querySelector('[data-testid="sync-error"]');
      expect(error.textContent).toContain('Could not reach the Clock-IT service.');
      expect(error.getAttribute('role')).toBe('alert');
    });

    it('shows the Failed status without an error line when none was given', () => {
      fixture.componentRef.setInput('syncStatus', {
        status: 'FAILED',
        label: 'Failed',
        error: null,
      });
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('[data-testid="sync-status"]').textContent,
      ).toContain('Failed');
      expect(fixture.nativeElement.querySelector('[data-testid="sync-error"]')).toBeNull();
    });
  });

  it('onDateSelected() emits formatted period string when a date is provided', () => {
    const emitted: string[] = [];
    component.periodChange.subscribe((p: string) => emitted.push(p));

    (component as unknown as { onDateSelected: (d: Date | null) => void }).onDateSelected(
      new Date(2025, 2, 15),
    );

    expect(emitted).toEqual(['March-2025']);
  });

  it('onDateSelected() emits empty string when null is provided', () => {
    const emitted: string[] = [];
    component.periodChange.subscribe((p: string) => emitted.push(p));

    (component as unknown as { onDateSelected: (d: Date | null) => void }).onDateSelected(null);

    expect(emitted).toEqual(['']);
  });
});
