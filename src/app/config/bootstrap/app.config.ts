import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { provideRouter, Router, withViewTransitions } from '@angular/router';
import { provideApollo } from 'apollo-angular';

import { routes } from '@routes/app.routes';
import { AuthService } from '@core/services/auth/auth.service';
import { UserService } from '@core/services/user/user.service';
import { authInterceptor } from '@core/interceptors/auth.interceptor';
import { apolloClient } from '@config/graphql-provider/apollo.client';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withViewTransitions()),
    provideHttpClient(withFetch(), withInterceptors([authInterceptor])),
    provideApollo(apolloClient),
    provideAppInitializer(() => {
      const auth = inject(AuthService);
      const user = inject(UserService);
      const router = inject(Router);
      return (async () => {
        try {
          await auth.initializeAuth();
          // Only load the current user when a session exists. Calling this while
          // unauthenticated triggers a 401 → failed refresh → logout loop that
          // bounces visitors to the SSO logout page instead of the /login screen.
          if (auth.isAuthenticated) {
            user.initialize();
          }
        } catch {
          await router.navigateByUrl('/error');
        }
      })();
    }),
  ],
};
