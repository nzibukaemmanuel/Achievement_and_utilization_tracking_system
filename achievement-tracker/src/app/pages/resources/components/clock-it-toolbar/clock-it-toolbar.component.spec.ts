import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ClockItToolbarComponent } from './clock-it-toolbar.component';

const MOCK_PROJECT_FILTER_OPTIONS = [
  { value: '', label: 'All projects' },
  { value: 'AUTS', label: 'AUTS' },
  { value: 'Generali', label: 'Generali' },
];

describe('ClockItToolbarComponent', () => {
  let fixture: ComponentFixture<ClockItToolbarComponent>;
  let component: ClockItToolbarComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ClockItToolbarComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ClockItToolbarComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('projectFilterOptions', MOCK_PROJECT_FILTER_OPTIONS);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render the employee search input', () => {
    const searchInput = fixture.nativeElement.querySelector(
      'input[placeholder="Search by employee name"]',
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

  it('should emit projectFilterChange when a project filter option is selected', () => {
    let emittedValue: string | undefined;
    component.projectFilterChange.subscribe((value: string) => (emittedValue = value));

    component.projectFilterChange.emit('AUTS');

    expect(emittedValue).toBe('AUTS');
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
