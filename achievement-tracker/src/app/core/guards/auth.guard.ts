import { inject } from '@angular/core';
import { CanActivateFn } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from '@core/services/auth.service';

export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);

  if (auth.isAuthenticated) {
    return true;
  }

  return auth.refresh().pipe(
    map((refreshed) => {
      if (refreshed) return true;
      auth.login();
      return false;
    }),
  );
};
