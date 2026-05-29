import { TestBed } from '@angular/core/testing';
import { ProjectsPageComponent } from './projects-page.component';

describe('ProjectsPageComponent', () => {
  it('renders the scoring frameworks table with dummy data', () => {
    TestBed.configureTestingModule({ imports: [ProjectsPageComponent] });
    const fixture = TestBed.createComponent(ProjectsPageComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Scoring Frameworks');
    expect(fixture.nativeElement.textContent).toContain('Platform Delivery');
    expect(fixture.nativeElement.textContent).toContain('35%');
  });

  it('opens the manage columns panel', () => {
    TestBed.configureTestingModule({ imports: [ProjectsPageComponent] });
    const fixture = TestBed.createComponent(ProjectsPageComponent);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector(
      'button[title="Manage Columns"]',
    ) as HTMLButtonElement;
    button.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Select All');
  });
});
