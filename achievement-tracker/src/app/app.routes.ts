import { Routes } from '@angular/router';
import { authGuard } from '@core/guards/auth.guard';
import { AppShellComponent } from '@shared/layout/app-shell/app-shell.component';

export const routes: Routes = [
  {
    path: '',
    canActivate: [authGuard],
    component: AppShellComponent,
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'dashboard',
      },
      {
        path: 'dashboard',
        title: 'Dashboard – AUTS',
        loadComponent: () =>
          import('@features/dashboard/pages/dashboard-page.component').then(
            (m) => m.DashboardPageComponent,
          ),
      },
      {
        path: 'resources',
        title: 'Resources – AUTS',
        loadComponent: () =>
          import('@features/resources/pages/resources-page.component').then(
            (m) => m.ResourcesPageComponent,
          ),
      },
      {
        path: 'pi',
        children: [
          {
            path: '',
            title: 'PI – AUTS',
            loadComponent: () =>
              import('@pages/pi/pi-list.component').then((m) => m.PiListComponent),
          },
          {
            path: ':id/objective-scores',
            title: 'PI Objective Scores – AUTS',
            loadComponent: () =>
              import('@pages/pi/objective-scores/pi-objective-scores-page.component').then(
                (m) => m.PiObjectiveScoresPageComponent,
              ),
          },
          {
            path: ':id',
            title: 'PI Details – AUTS',
            loadComponent: () =>
              import('@pages/pi/pi-detail.component').then((m) => m.PiDetailComponent),
          },
        ],
      },
      {
        path: 'bonus-calculator',
        title: 'Bonus Calculator – AUTS',
        loadComponent: () =>
          import('@features/bonus-calculator/pages/bonus-calculator-page.component').then(
            (m) => m.BonusCalculatorPageComponent,
          ),
      },
      {
        path: 'configurations',
        children: [
          {
            path: '',
            title: 'Configurations – AUTS',
            loadComponent: () =>
              import('@features/configurations/pages/configurations-page.component').then(
                (m) => m.ConfigurationsPageComponent,
              ),
          },
          {
            path: 'new',
            title: 'New Configuration – AUTS',
            loadComponent: () =>
              import('@features/configurations/pages/configurations-editor.component').then(
                (m) => m.ConfigurationsEditorComponent,
              ),
          },
        ],
      },
      {
        path: 'configurations/global-metrics',
        title: 'Global Metrics – AUTS',
        loadComponent: () =>
          import('@features/configurations/pages/global-metrics-page.component').then(
            (m) => m.GlobalMetricsPageComponent,
          ),
      },
      {
        path: 'role-management',
        title: 'Role Management – AUTS',
        loadComponent: () =>
          import('@pages/role-management/role-management-page.component').then(
            (m) => m.RoleManagementPageComponent,
          ),
      },
    ],
  },
  {
    path: 'login',
    title: 'Sign In – AUTS',
    loadComponent: () =>
      import('@features/auth/pages/sign-in/sign-in-page.component').then(
        (m) => m.SignInPageComponent,
      ),
  },
  {
    path: 'error',
    title: 'Error – AUTS',
    loadComponent: () =>
      import('@features/auth/pages/error/auth-error-page.component').then(
        (m) => m.AuthErrorPageComponent,
      ),
  },
  {
    path: '**',
    title: 'Error – AUTS',
    loadComponent: () =>
      import('@features/auth/pages/error/auth-error-page.component').then(
        (m) => m.AuthErrorPageComponent,
      ),
  },
];
