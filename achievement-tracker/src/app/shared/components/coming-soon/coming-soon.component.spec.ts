import { TestBed } from '@angular/core/testing';
import { ComingSoonComponent } from './coming-soon.component';

describe('ComingSoonComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [ComingSoonComponent] });
  });

  it('renders the title with the "— coming soon" suffix in the heading', () => {
    const fixture = TestBed.createComponent(ComingSoonComponent);
    fixture.componentRef.setInput('title', 'Projects');
    fixture.componentRef.setInput('description', 'irrelevant');
    fixture.detectChanges();

    const heading = fixture.nativeElement.querySelector('h1');
    expect(heading?.textContent).toContain('Projects — coming soon');
  });

  it('renders the description verbatim', () => {
    const fixture = TestBed.createComponent(ComingSoonComponent);
    fixture.componentRef.setInput('title', 'PI');
    fixture.componentRef.setInput('description', 'Submit indicators from here.');
    fixture.detectChanges();

    const paragraph = fixture.nativeElement.querySelector('p');
    expect(paragraph?.textContent).toContain('Submit indicators from here.');
  });
});
