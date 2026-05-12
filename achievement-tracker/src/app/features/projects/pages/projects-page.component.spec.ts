import { TestBed } from '@angular/core/testing';
import { ProjectsPageComponent } from './projects-page.component';

describe('ProjectsPageComponent', () => {
  it('delegates to <auts-coming-soon> with the Projects title', () => {
    TestBed.configureTestingModule({ imports: [ProjectsPageComponent] });
    const fixture = TestBed.createComponent(ProjectsPageComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain(
      'Projects — coming soon',
    );
  });
});
