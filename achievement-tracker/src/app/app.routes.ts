import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadChildren: () =>
      import('@features/auth/auth.routes')
        .then((m) => m.authRoutes)
        .catch(() =>
          import('@features/auth/pages/error/auth-error-page.component').then((m) => [
            { path: '**', component: m.AuthErrorPageComponent },
          ]),
        ),
  },
  {
    path: 'error',
    loadComponent: () =>
      import('@features/auth/pages/error/auth-error-page.component').then(
        (m) => m.AuthErrorPageComponent,
      ),
  },
];
