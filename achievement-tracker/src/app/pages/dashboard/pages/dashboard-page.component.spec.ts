import { TestBed } from '@angular/core/testing';
import { DashboardPageComponent } from './dashboard-page.component';

describe('DashboardPageComponent', () => {
  it('delegates to <auts-coming-soon> with the Dashboard title', () => {
    TestBed.configureTestingModule({ imports: [DashboardPageComponent] });
    const fixture = TestBed.createComponent(DashboardPageComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain(
      'Dashboard — coming soon',
    );
  });
});
