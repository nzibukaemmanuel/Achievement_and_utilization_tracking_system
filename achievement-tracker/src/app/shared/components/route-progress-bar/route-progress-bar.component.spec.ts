import { TestBed } from '@angular/core/testing';
import { NavigationCancel, NavigationEnd, NavigationStart, Router } from '@angular/router';
import { Subject } from 'rxjs';
import { RouteProgressBarComponent } from './route-progress-bar.component';

describe('RouteProgressBarComponent', () => {
  let events: Subject<unknown>;

  const create = () => {
    const fixture = TestBed.createComponent(RouteProgressBarComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    events = new Subject<unknown>();
    TestBed.configureTestingModule({
      imports: [RouteProgressBarComponent],
      providers: [{ provide: Router, useValue: { events } }],
    });
  });

  afterEach(() => vi.clearAllMocks());

  it('renders nothing before any navigation event', () => {
    const fixture = create();
    expect(fixture.nativeElement.querySelector('[role="progressbar"]')).toBeNull();
  });

  it('shows the progress bar on NavigationStart', () => {
    const fixture = create();
    events.next(new NavigationStart(1, '/next'));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="progressbar"]')).toBeTruthy();
  });

  it('hides the progress bar on NavigationEnd', () => {
    const fixture = create();
    events.next(new NavigationStart(1, '/next'));
    fixture.detectChanges();
    events.next(new NavigationEnd(1, '/next', '/next'));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="progressbar"]')).toBeNull();
  });

  it('hides the progress bar on NavigationCancel', () => {
    const fixture = create();
    events.next(new NavigationStart(1, '/next'));
    fixture.detectChanges();
    events.next(new NavigationCancel(1, '/next', 'cancelled'));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="progressbar"]')).toBeNull();
  });
});
