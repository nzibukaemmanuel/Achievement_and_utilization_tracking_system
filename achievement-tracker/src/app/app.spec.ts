import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { CookieService } from 'ngx-cookie-service';
import { routes } from './app.routes';
import { SignInPageComponent } from './features/auth/pages/sign-in/sign-in-page.component';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideHttpClient(), CookieService],
    }).compileComponents();
  });

  it('should render sign in screen', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/login', SignInPageComponent);
    const compiled = harness.routeNativeElement as HTMLElement;

    expect(compiled.querySelector('h1')?.textContent).toContain('Sign in');
    expect(compiled.querySelector('button')?.textContent).toContain('Sign in');
  });
});
