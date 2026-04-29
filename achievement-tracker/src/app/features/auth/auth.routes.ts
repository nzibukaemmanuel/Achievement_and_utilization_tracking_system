import { Routes } from '@angular/router';

export const authRoutes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'login',
  },
  {
    path: 'login',
    title: 'Sign In – AUTS',
    loadComponent: () =>
      import('./pages/sign-in/sign-in-page.component')
        .then((m) => m.SignInPageComponent)
        .catch(() =>
          import('./pages/error/auth-error-page.component').then((m) => m.AuthErrorPageComponent),
        ),
  },
  {
    path: '**',
    title: 'Error – AUTS',
    loadComponent: () =>
      import('./pages/error/auth-error-page.component').then((m) => m.AuthErrorPageComponent),
  },
];
