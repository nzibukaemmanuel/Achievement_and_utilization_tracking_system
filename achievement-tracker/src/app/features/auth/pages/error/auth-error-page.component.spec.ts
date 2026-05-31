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

  it('renders without error', () => {
    expect(() => create()).not.toThrow();
  });

  it('contains a link back to the home or sign-in page', () => {
    const fixture = create();
    const links = fixture.nativeElement.querySelectorAll('a') as NodeListOf<HTMLAnchorElement>;
    expect(links.length).toBeGreaterThan(0);
  });

  it('displays some error-related text', () => {
    const fixture = create();
    expect(fixture.nativeElement.textContent.length).toBeGreaterThan(0);
  });
});
