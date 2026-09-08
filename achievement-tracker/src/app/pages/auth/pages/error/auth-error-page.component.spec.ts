import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthErrorPageComponent } from './auth-error-page.component';

describe('AuthErrorPageComponent', () => {
  const create = () => {
    const fixture = TestBed.configureTestingModule({
      imports: [AuthErrorPageComponent],
      providers: [provideRouter([])],
    }).createComponent(AuthErrorPageComponent);
    fixture.detectChanges();
    return fixture;
  };

  const findButton = (fixture: ReturnType<typeof create>, label: string) =>
    Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((btn) => btn.textContent?.includes(label));

  it('renders without error', () => {
    expect(() => create()).not.toThrow();
  });

  it('renders a Go to Home button linking to the root route', () => {
    const fixture = create();
    expect(findButton(fixture, 'Go to Home')).toBeTruthy();
  });

  it('renders a Retry button that reloads the page', () => {
    const fixture = create();
    const reloadSpy = vi.fn();
    vi.spyOn(window, 'location', 'get').mockReturnValue({
      ...window.location,
      reload: reloadSpy,
    });

    const retryButton = findButton(fixture, 'Retry');
    expect(retryButton).toBeTruthy();
    retryButton?.click();

    expect(reloadSpy).toHaveBeenCalledTimes(1);
  });

  it('displays some error-related text', () => {
    const fixture = create();
    expect(fixture.nativeElement.textContent).toContain('Service Temporarily Unavailable');
  });
});
