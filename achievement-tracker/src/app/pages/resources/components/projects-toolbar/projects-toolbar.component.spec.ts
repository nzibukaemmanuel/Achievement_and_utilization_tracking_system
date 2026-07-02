import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ProjectsToolbarComponent } from './projects-toolbar.component';

describe('ProjectsToolbarComponent', () => {
  let fixture: ComponentFixture<ProjectsToolbarComponent>;
  let component: ProjectsToolbarComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProjectsToolbarComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ProjectsToolbarComponent);
    component = fixture.componentInstance;

    fixture.componentRef.setInput('typeFilterOptions', [
      { value: '', label: 'All Types' },
      { value: 'Client', label: 'Client' },
    ]);

    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render the search input with placeholder', () => {
    const searchInput = fixture.nativeElement.querySelector('input[placeholder="Search by name"]');
    expect(searchInput).toBeTruthy();
  });

  it('should emit projectSearchChange when the search input changes', () => {
    vi.useFakeTimers();
    let emittedValue: string | undefined;
    component.projectSearchChange.subscribe((value: string) => (emittedValue = value));

    const searchInput = fixture.nativeElement.querySelector('input');
    searchInput.value = 'Zebrabox';
    searchInput.dispatchEvent(new Event('input'));
    vi.advanceTimersByTime(300);
    vi.useRealTimers();

    expect(emittedValue).toBe('Zebrabox');
  });

  it('should render the dropdown filter', () => {
    const dropdown = fixture.nativeElement.querySelector('auts-dropdown-filter');
    expect(dropdown).toBeTruthy();
  });
});
