import { Routes } from '@angular/router';
import { authGuard } from '@core/guards/auth.guard';
import { roleGuard } from '@core/guards/role.guard';
import {
  ADMIN_AND_DELIVERY_COACH,
  ADMIN_DC_AND_STAFFING,
  ADMIN_STAFFING_AND_FINANCE,
  MANAGEMENT_ONLY,
  STAKEHOLDER_ONLY,
} from '@helpers/permissions';
import { AppShellComponent } from '@shared/layouts/app-shell/app-shell.component';
import { AUTH_ROUTES } from '@routes/auth.routes';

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
        canActivate: [roleGuard],
        data: { allowedRoles: MANAGEMENT_ONLY },
        loadComponent: () =>
          import('@pages/dashboard/pages/dashboard-page.component').then(
            (m) => m.DashboardPageComponent,
          ),
        loadChildren: () => import('@routes/dashboard.routes').then((m) => m.DASHBOARD_ROUTES),
      },
      {
        path: 'resources/projects/:id',
        canActivate: [roleGuard],
        data: { allowedRoles: ADMIN_DC_AND_STAFFING },
        loadComponent: () =>
          import('@pages/resources/pages/project-detail-page.component').then(
            (m) => m.ProjectDetailPageComponent,
          ),
      },
      {
        path: 'resources',
        canActivate: [roleGuard],
        data: { allowedRoles: ADMIN_DC_AND_STAFFING },
        loadComponent: () =>
          import('@pages/resources/pages/resources-page.component').then(
            (m) => m.ResourcesPageComponent,
          ),
        loadChildren: () => import('@routes/resources.routes').then((m) => m.RESOURCES_ROUTES),
      },
      {
        path: 'pi',
        canActivate: [roleGuard],
        data: { allowedRoles: ADMIN_AND_DELIVERY_COACH },
        loadChildren: () => import('@routes/pi.routes').then((m) => m.PI_ROUTES),
      },
      {
        path: 'utilization-period',
        canActivate: [roleGuard],
        data: { allowedRoles: ADMIN_STAFFING_AND_FINANCE },
        loadChildren: () =>
          import('@routes/bonus-period.routes').then((m) => m.BONUS_PERIOD_ROUTES),
      },
      {
        path: 'bonus-calculator',
        canActivate: [roleGuard],
        data: { allowedRoles: ADMIN_STAFFING_AND_FINANCE },
        loadChildren: () =>
          import('@routes/bonus-calculator.routes').then((m) => m.BONUS_CALCULATOR_ROUTES),
      },
      {
        path: 'configurations',
        canActivate: [roleGuard],
        data: { allowedRoles: ADMIN_DC_AND_STAFFING },
        loadChildren: () =>
          import('@routes/configurations.routes').then((m) => m.CONFIGURATIONS_ROUTES),
      },
    ],
  },
  {
    path: 'my-surveys',
    canActivate: [authGuard, roleGuard],
    data: { allowedRoles: STAKEHOLDER_ONLY },
    loadComponent: () =>
      import('@pages/my-surveys/pages/my-surveys-page.component').then(
        (m) => m.MySurveysPageComponent,
      ),
  },
  {
    path: 'my-surveys/:inviteId',
    canActivate: [authGuard, roleGuard],
    data: { allowedRoles: STAKEHOLDER_ONLY },
    loadComponent: () =>
      import('@pages/my-surveys/pages/feedback-submit-page.component').then(
        (m) => m.FeedbackSubmitPageComponent,
      ),
  },
  {
    path: 'welcome',
    title: 'Welcome – AUTS',
    canActivate: [authGuard],
    loadComponent: () =>
      import('@pages/welcome/pages/welcome-page.component').then((m) => m.WelcomePageComponent),
  },
  ...AUTH_ROUTES,
  {
    path: '**',
    title: 'Error – AUTS',
    loadComponent: () =>
      import('@pages/auth/pages/error/auth-error-page.component').then(
        (m) => m.AuthErrorPageComponent,
      ),
  },
];
