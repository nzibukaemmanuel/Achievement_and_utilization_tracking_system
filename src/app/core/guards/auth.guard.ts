import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from '@core/services/auth/auth.service';

export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.isAuthenticated) {
    return true;
  }

  return auth.refresh().pipe(
    map((refreshed) => {
      if (refreshed) return true;
      auth.setPostLoginRedirect(state.url);
      return router.createUrlTree(['/login']);
    }),
  );
};
