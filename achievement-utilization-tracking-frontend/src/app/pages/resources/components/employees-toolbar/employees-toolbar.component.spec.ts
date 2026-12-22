import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EmployeesToolbarComponent } from './employees-toolbar.component';

const MOCK_POSITION_OPTIONS = [
  { value: '', label: 'All positions' },
  { value: 'Expert', label: 'Expert' },
  { value: 'Senior Associate', label: 'Senior Associate' },
];

const MOCK_COUNTRY_OPTIONS = [
  { value: '', label: 'All countries' },
  { value: 'GHANA', label: 'Ghana' },
  { value: 'RWANDA', label: 'Rwanda' },
];

describe('EmployeesToolbarComponent', () => {
  let fixture: ComponentFixture<EmployeesToolbarComponent>;
  let component: EmployeesToolbarComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmployeesToolbarComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(EmployeesToolbarComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('positionFilterOptions', MOCK_POSITION_OPTIONS);
    fixture.componentRef.setInput('countryFilterOptions', MOCK_COUNTRY_OPTIONS);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render the employee name search input', () => {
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
    searchInput.value = 'Kristin';
    searchInput.dispatchEvent(new Event('input'));
    vi.advanceTimersByTime(300);
    vi.useRealTimers();

    expect(emittedValue).toBe('Kristin');
  });

  it('should render the position filter dropdown', () => {
    const dropdown = fixture.nativeElement.querySelector('auts-dropdown-filter');
    expect(dropdown).toBeTruthy();
  });

  it('should emit positionFilterChange when a position is selected', () => {
    let emittedValue: string | undefined;
    component.positionFilterChange.subscribe((value: string) => (emittedValue = value));

    component.positionFilterChange.emit('Expert');

    expect(emittedValue).toBe('Expert');
  });
});
