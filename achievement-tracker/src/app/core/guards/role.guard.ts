import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { UserService } from '@core/services/user/user.service';
import { getHomeRoute, hasRole } from '@helpers/permissions';

export const roleGuard: CanActivateFn = async (route) => {
  const user = inject(UserService);
  const router = inject(Router);

  await user.userLoaded;

  const allowedRoles = route.data?.['allowedRoles'] as readonly string[] | undefined;
  if (!allowedRoles) return true;

  if (hasRole(user.role(), allowedRoles)) return true;
  return router.createUrlTree([getHomeRoute(user.role())]);
};
