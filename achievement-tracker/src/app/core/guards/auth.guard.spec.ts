import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { firstValueFrom, isObservable, Observable, of } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { authGuard } from './auth.guard';

describe('authGuard', () => {
  let authStub: {
    isAuthenticated: boolean;
    refresh: ReturnType<typeof vi.fn>;
    login: ReturnType<typeof vi.fn>;
  };

  const route = {} as ActivatedRouteSnapshot;
  const state = {} as RouterStateSnapshot;

  beforeEach(() => {
    authStub = {
      isAuthenticated: false,
      refresh: vi.fn(),
      login: vi.fn(),
    };
    TestBed.configureTestingModule({
      providers: [{ provide: AuthService, useValue: authStub }],
    });
  });

  it('returns true synchronously when already authenticated', () => {
    authStub.isAuthenticated = true;
    const result = TestBed.runInInjectionContext(() => authGuard(route, state));
    expect(result).toBe(true);
    expect(authStub.refresh).not.toHaveBeenCalled();
  });

  it('returns true after a successful refresh', async () => {
    authStub.refresh.mockReturnValue(of(true));
    const result$ = TestBed.runInInjectionContext(() => authGuard(route, state));
    expect(isObservable(result$)).toBe(true);
    await expect(firstValueFrom(result$ as Observable<boolean>)).resolves.toBe(true);
    expect(authStub.login).not.toHaveBeenCalled();
  });

  it('triggers SSO login and returns false when refresh fails', async () => {
    authStub.refresh.mockReturnValue(of(false));
    const result$ = TestBed.runInInjectionContext(() => authGuard(route, state));
    await expect(firstValueFrom(result$ as Observable<boolean>)).resolves.toBe(false);
    expect(authStub.login).toHaveBeenCalledTimes(1);
  });
});
