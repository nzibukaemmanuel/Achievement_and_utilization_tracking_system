import { TestBed } from '@angular/core/testing';
import { AuthService } from '@core/services/auth/auth.service';
import { SignInPageComponent } from './sign-in-page.component';

describe('SignInPageComponent', () => {
  let mockAuth: { login: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    mockAuth = { login: vi.fn() };
    TestBed.configureTestingModule({
      imports: [SignInPageComponent],
      providers: [{ provide: AuthService, useValue: mockAuth }],
    });
  });

  afterEach(() => vi.clearAllMocks());

  it('renders without errors', () => {
    const fixture = TestBed.createComponent(SignInPageComponent);
    expect(() => fixture.detectChanges()).not.toThrow();
  });

  it('loading signal starts as false', () => {
    const fixture = TestBed.createComponent(SignInPageComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance['loading']()).toBe(false);
  });

  describe('signIn()', () => {
    it('sets loading to true and calls auth.login()', () => {
      const fixture = TestBed.createComponent(SignInPageComponent);
      fixture.detectChanges();
      fixture.componentInstance['signIn']();
      expect(fixture.componentInstance['loading']()).toBe(true);
      expect(mockAuth.login).toHaveBeenCalledOnce();
    });

    it('clicking the sign-in button triggers signIn via DOM event', () => {
      const fixture = TestBed.createComponent(SignInPageComponent);
      fixture.detectChanges();
      const btn = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
      if (btn) {
        btn.click();
        fixture.detectChanges();
      }
      expect(mockAuth.login).toHaveBeenCalled();
    });
  });
});
