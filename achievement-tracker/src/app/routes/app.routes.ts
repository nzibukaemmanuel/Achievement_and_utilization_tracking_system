import { Routes } from '@angular/router';
import { authGuard } from '@core/guards/auth.guard';
import { roleGuard } from '@core/guards/role.guard';
import {
  ADMIN_AND_DELIVERY_COACH,
  ADMIN_DC_AND_STAFFING,
  ADMIN_STAFFING_AND_FINANCE,
  MANAGEMENT_ONLY,
} from '@helpers/permissions';
import { AppShellComponent } from '@shared/layouts/app-shell/app-shell.component';
import { AUTH_ROUTES } from '@routes/auth.routes';
import { BONUS_CALCULATOR_ROUTES } from '@routes/bonus-calculator.routes';
import { BONUS_PERIOD_ROUTES } from '@routes/bonus-period.routes';
import { CONFIGURATIONS_ROUTES } from '@routes/configurations.routes';
import { DASHBOARD_ROUTES } from '@routes/dashboard.routes';
import { PI_ROUTES } from '@routes/pi.routes';
import { RESOURCES_ROUTES } from '@routes/resources.routes';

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
        children: DASHBOARD_ROUTES,
      },
      {
        path: 'resources',
        canActivate: [roleGuard],
        data: { allowedRoles: ADMIN_DC_AND_STAFFING },
        loadComponent: () =>
          import('@pages/resources/pages/resources-page.component').then(
            (m) => m.ResourcesPageComponent,
          ),
        children: RESOURCES_ROUTES,
      },
      {
        path: 'pi',
        canActivate: [roleGuard],
        data: { allowedRoles: ADMIN_AND_DELIVERY_COACH },
        children: PI_ROUTES,
      },
      {
        path: 'bonus-period',
        canActivate: [roleGuard],
        data: { allowedRoles: ADMIN_STAFFING_AND_FINANCE },
        children: BONUS_PERIOD_ROUTES,
      },
      {
        path: 'bonus-calculator',
        canActivate: [roleGuard],
        data: { allowedRoles: ADMIN_STAFFING_AND_FINANCE },
        children: BONUS_CALCULATOR_ROUTES,
      },
      {
        path: 'configurations',
        canActivate: [roleGuard],
        data: { allowedRoles: ADMIN_DC_AND_STAFFING },
        children: CONFIGURATIONS_ROUTES,
      },
    ],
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
