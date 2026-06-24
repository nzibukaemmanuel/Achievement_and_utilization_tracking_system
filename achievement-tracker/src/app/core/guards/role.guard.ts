import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { UserService } from '@core/services/user/user.service';
import { hasRole } from '@helpers/permissions';

function getHomeRoute(role: string): string {
  if (role === 'STAFFING_TEAM' || role === 'FINANCE') return '/bonus-calculator';
  if (role === 'HR') return '/resources';
  return '/dashboard';
}

export const roleGuard: CanActivateFn = async (route) => {
  const user = inject(UserService);
  const router = inject(Router);

  await user.userLoaded;

  const allowedRoles = route.data?.['allowedRoles'] as readonly string[] | undefined;
  if (!allowedRoles) return true;

  if (hasRole(user.role(), allowedRoles)) return true;
  return router.createUrlTree([getHomeRoute(user.role())]);
};
