import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot } from '@angular/router';
import { roleGuard } from './role.guard';
import { UserService } from '@core/services/user/user.service';

describe('roleGuard', () => {
  let currentRole: string;
  let userStub: { userLoaded: Promise<void>; role: () => string };
  let routerStub: { createUrlTree: ReturnType<typeof vi.fn> };

  const route = (allowedRoles?: string[]): ActivatedRouteSnapshot =>
    ({ data: allowedRoles ? { allowedRoles } : {} }) as unknown as ActivatedRouteSnapshot;
  const state = {} as RouterStateSnapshot;

  beforeEach(() => {
    currentRole = 'ADMIN';
    userStub = {
      userLoaded: Promise.resolve(),
      role: () => currentRole,
    };
    routerStub = {
      createUrlTree: vi.fn().mockReturnValue({ toString: () => '/dashboard' }),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: UserService, useValue: userStub },
        { provide: Router, useValue: routerStub },
      ],
    });
  });

  it('returns true when no allowedRoles are defined on the route', async () => {
    const result = await TestBed.runInInjectionContext(() => roleGuard(route(), state));
    expect(result).toBe(true);
  });

  it('returns true when the user has an allowed role', async () => {
    currentRole = 'ADMIN';
    const result = await TestBed.runInInjectionContext(() =>
      roleGuard(route(['ADMIN', 'DELIVERY_COACH']), state),
    );
    expect(result).toBe(true);
  });

  it('redirects to /dashboard when the user does not have an allowed role', async () => {
    currentRole = 'HR';
    const result = await TestBed.runInInjectionContext(() => roleGuard(route(['ADMIN']), state));
    expect(routerStub.createUrlTree).toHaveBeenCalledWith(['/dashboard']);
    expect(result).not.toBe(true);
  });

  it('redirects to /dashboard for an empty allowedRoles array', async () => {
    currentRole = 'ADMIN';
    const result = await TestBed.runInInjectionContext(() => roleGuard(route([]), state));
    expect(routerStub.createUrlTree).toHaveBeenCalledWith(['/dashboard']);
    expect(result).not.toBe(true);
  });

  it('awaits userLoaded before checking roles', async () => {
    let resolved = false;
    userStub.userLoaded = new Promise((res) =>
      setTimeout(() => {
        resolved = true;
        res();
      }, 0),
    );
    currentRole = 'ADMIN';
    const guardPromise = TestBed.runInInjectionContext(() => roleGuard(route(['ADMIN']), state));
    await guardPromise;
    expect(resolved).toBe(true);
  });
});
