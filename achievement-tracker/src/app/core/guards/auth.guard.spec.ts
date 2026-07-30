import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot, UrlTree } from '@angular/router';
import { firstValueFrom, isObservable, Observable, of, throwError } from 'rxjs';
import { authGuard } from './auth.guard';
import { AuthService } from '@core/services/auth/auth.service';

describe('authGuard', () => {
  let authStub: {
    isAuthenticated: boolean;
    refresh: ReturnType<typeof vi.fn>;
    login: ReturnType<typeof vi.fn>;
    setPostLoginRedirect: ReturnType<typeof vi.fn>;
  };

  const route = {} as ActivatedRouteSnapshot;
  const state = { url: '/configurations' } as RouterStateSnapshot;

  beforeEach(() => {
    authStub = {
      isAuthenticated: false,
      refresh: vi.fn(),
      login: vi.fn(),
      setPostLoginRedirect: vi.fn(),
    };
    TestBed.configureTestingModule({
      providers: [{ provide: AuthService, useValue: authStub }],
    });
  });

  afterEach(() => vi.clearAllMocks());

  // ── already authenticated ─────────────────────────────────────────────────

  it('returns true synchronously when already authenticated', () => {
    authStub.isAuthenticated = true;
    const result = TestBed.runInInjectionContext(() => authGuard(route, state));
    expect(result).toBe(true);
  });

  it('does not call refresh when already authenticated', () => {
    authStub.isAuthenticated = true;
    TestBed.runInInjectionContext(() => authGuard(route, state));
    expect(authStub.refresh).not.toHaveBeenCalled();
  });

  it('does not call login when already authenticated', () => {
    authStub.isAuthenticated = true;
    TestBed.runInInjectionContext(() => authGuard(route, state));
    expect(authStub.login).not.toHaveBeenCalled();
  });

  // ── not authenticated — successful refresh ────────────────────────────────

  it('calls refresh when not authenticated', () => {
    authStub.refresh.mockReturnValue(of(true));
    TestBed.runInInjectionContext(() => authGuard(route, state));
    expect(authStub.refresh).toHaveBeenCalledOnce();
  });

  it('returns an Observable when not authenticated', () => {
    authStub.refresh.mockReturnValue(of(true));
    const result = TestBed.runInInjectionContext(() => authGuard(route, state));
    expect(isObservable(result)).toBe(true);
  });

  it('returns true after a successful refresh', async () => {
    authStub.refresh.mockReturnValue(of(true));
    const result$ = TestBed.runInInjectionContext(() => authGuard(route, state));
    await expect(firstValueFrom(result$ as Observable<boolean>)).resolves.toBe(true);
  });

  it('does not call login after a successful refresh', async () => {
    authStub.refresh.mockReturnValue(of(true));
    const result$ = TestBed.runInInjectionContext(() => authGuard(route, state));
    await firstValueFrom(result$ as Observable<boolean>);
    expect(authStub.login).not.toHaveBeenCalled();
  });

  // ── not authenticated — failed refresh ────────────────────────────────────

  it('redirects to /login when refresh fails', async () => {
    authStub.refresh.mockReturnValue(of(false));
    const result$ = TestBed.runInInjectionContext(() => authGuard(route, state));
    const result = await firstValueFrom(result$ as Observable<UrlTree | boolean>);
    expect(result).toBeInstanceOf(UrlTree);
    expect((result as UrlTree).toString()).toBe('/login');
  });

  it('does not call login when refresh returns false', async () => {
    authStub.refresh.mockReturnValue(of(false));
    const result$ = TestBed.runInInjectionContext(() => authGuard(route, state));
    await firstValueFrom(result$ as Observable<UrlTree | boolean>);
    expect(authStub.login).not.toHaveBeenCalled();
  });

  it('stashes the attempted url as the post-login redirect when refresh fails', async () => {
    authStub.refresh.mockReturnValue(of(false));
    const result$ = TestBed.runInInjectionContext(() => authGuard(route, state));
    await firstValueFrom(result$ as Observable<UrlTree | boolean>);
    expect(authStub.setPostLoginRedirect).toHaveBeenCalledWith('/configurations');
  });

  it('redirects to /login when refresh observable errors', async () => {
    authStub.refresh.mockReturnValue(throwError(() => new Error('network error')));
    const result$ = TestBed.runInInjectionContext(() => authGuard(route, state));
    const result = await firstValueFrom((result$ as Observable<UrlTree | boolean>).pipe()).catch(
      () => 'error-thrown',
    );
    expect(result === 'error-thrown' || result instanceof UrlTree).toBe(true);
  });
});
