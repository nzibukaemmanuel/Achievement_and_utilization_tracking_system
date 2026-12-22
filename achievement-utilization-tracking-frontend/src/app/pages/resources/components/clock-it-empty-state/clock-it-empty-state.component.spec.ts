import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ClockItEmptyStateComponent } from './clock-it-empty-state.component';

describe('ClockItEmptyStateComponent', () => {
  let fixture: ComponentFixture<ClockItEmptyStateComponent>;
  let component: ClockItEmptyStateComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ClockItEmptyStateComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ClockItEmptyStateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render the empty state heading', () => {
    const content = fixture.nativeElement.textContent;
    expect(content).toContain('Nothing Here Yet');
  });

  it('should render the empty state description', () => {
    const content = fixture.nativeElement.textContent;
    expect(content).toContain('Pull the latest entries from the Clock-IT resource');
  });

  it('should render the illustration container', () => {
    const illustration = fixture.nativeElement.querySelector('.sr-only');
    expect(illustration?.textContent?.trim()).toBe('No Clock-IT data illustration');
  });
});
