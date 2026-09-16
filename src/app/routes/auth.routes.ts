import { Routes } from '@angular/router';

export const AUTH_ROUTES: Routes = [
  {
    path: 'login',
    title: 'Sign In – AUTS',
    loadComponent: () =>
      import('@pages/auth/pages/sign-in/sign-in-page.component').then((m) => m.SignInPageComponent),
  },
  {
    path: 'error',
    title: 'Error – AUTS',
    loadComponent: () =>
      import('@pages/auth/pages/error/auth-error-page.component').then(
        (m) => m.AuthErrorPageComponent,
      ),
  },
];
