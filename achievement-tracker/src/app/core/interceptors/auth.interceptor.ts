import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { CookieService } from 'ngx-cookie-service';

import { AppConfigService } from '../services/app-config.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const config = inject(AppConfigService);

  // Avoid sending app tokens back to the SSO server.
  if (req.url.startsWith(config.ssoBaseUrl)) {
    return next(req);
  }

  const cookies = inject(CookieService);
  const token = cookies.get('app-token');
  if (!token) {
    return next(req);
  }

  return next(
    req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`,
      },
    }),
  );
};
