import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
    }).compileComponents();
  });

  it('should render title', async () => {
    const fixture = TestBed.createComponent(App);

    // 1. Trigger change detection to render the template
    fixture.detectChanges();

    // 2. Wait for any asynchronous activity (promises, etc.)
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;

    // 3. Now the h1 should have content
    expect(compiled.querySelector('h1')?.textContent).toContain(
      'Welcome to achievement-tracker Tracker!',
    );
  });
});
