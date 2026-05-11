import { TestBed } from '@angular/core/testing';
import { PiPageComponent } from './pi-page.component';

describe('PiPageComponent', () => {
  it('delegates to <auts-coming-soon> with the PI title', () => {
    TestBed.configureTestingModule({ imports: [PiPageComponent] });
    const fixture = TestBed.createComponent(PiPageComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain(
      'PI — coming soon',
    );
  });
});
