import { TestBed } from '@angular/core/testing';
import { BonusCalculatorPageComponent } from './bonus-calculator-page.component';

describe('BonusCalculatorPageComponent', () => {
  it('delegates to <auts-coming-soon> with the Bonus Calculator title', () => {
    TestBed.configureTestingModule({ imports: [BonusCalculatorPageComponent] });
    const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain(
      'Bonus Calculator — coming soon',
    );
  });
});
