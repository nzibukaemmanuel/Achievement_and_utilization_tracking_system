import { inject } from '@angular/core';
import { Routes } from '@angular/router';
import { authGuard } from '@core/guards/auth.guard';
import { roleGuard } from '@core/guards/role.guard';
import { UserService } from '@core/services/user/user.service';
import {
  ADMIN_AND_DELIVERY_COACH,
  ADMIN_AND_STAFFING,
  ADMIN_DC_AND_STAFFING,
  ADMIN_STAFFING_AND_FINANCE,
  hasRole,
} from '@helpers/permissions';
import { AppShellComponent } from '@shared/layouts/app-shell/app-shell.component';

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
        canActivate: [roleGuard],
        data: { allowedRoles: ADMIN_AND_DELIVERY_COACH },
        loadComponent: () =>
          import('@pages/dashboard/pages/dashboard-page.component').then(
            (m) => m.DashboardPageComponent,
          ),
      },
      {
        path: 'resources',
        title: 'Resources – AUTS',
        canActivate: [roleGuard],
        data: { allowedRoles: ADMIN_DC_AND_STAFFING },
        loadComponent: () =>
          import('@pages/resources/pages/resources-page.component').then(
            (m) => m.ResourcesPageComponent,
          ),
      },
      {
        path: 'pi',
        canActivate: [roleGuard],
        data: { allowedRoles: ADMIN_DC_AND_STAFFING },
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
            path: ':id/upload-preview',
            title: 'Upload Preview – AUTS',
            loadComponent: () =>
              import('@pages/pi/upload-preview/pi-upload-preview-page.component').then(
                (m) => m.PiUploadPreviewPageComponent,
              ),
          },
          {
            path: ':id/objectives-submitted',
            title: 'PI Objective Scores – AUTS',
            loadComponent: () =>
              import('@pages/pi/upload-preview/pi-objectives-submitted-page.component').then(
                (m) => m.PiObjectivesSubmittedPageComponent,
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
        canActivate: [roleGuard],
        data: { allowedRoles: ADMIN_STAFFING_AND_FINANCE },
        children: [
          {
            path: '',
            pathMatch: 'full',
            redirectTo: 'staffing',
          },
          {
            path: ':view',
            title: 'Bonus Calculator – AUTS',
            loadComponent: () =>
              import('@pages/bonus-calculator/pages/individual-monthly-score-page.component').then(
                (m) => m.BonusCalculatorPageComponent,
              ),
          },
          {
            path: 'bonus-scores',
            pathMatch: 'full',
            redirectTo: 'bonus-scores/staffing',
          },
          {
            path: 'bonus-scores/:view',
            title: 'Bonus Scores – AUTS',
            loadComponent: () =>
              import('@pages/bonus-calculator/pages/bonus-scores-page.component').then(
                (m) => m.BonusScoresPageComponent,
              ),
          },
        ],
      },
      {
        path: 'configurations',
        canActivate: [roleGuard],
        data: { allowedRoles: ADMIN_DC_AND_STAFFING },
        children: [
          {
            path: 'new',
            title: 'New Configuration – AUTS',
            canActivate: [roleGuard],
            data: { allowedRoles: ADMIN_AND_DELIVERY_COACH },
            loadComponent: () =>
              import('@pages/configurations/pages/configurations-editor.component').then(
                (m) => m.ConfigurationsEditorComponent,
              ),
          },
          {
            path: 'global-metrics',
            title: 'Global Metrics – AUTS',
            canActivate: [roleGuard],
            data: { allowedRoles: ADMIN_AND_DELIVERY_COACH },
            loadComponent: () =>
              import('@pages/configurations/pages/global-metrics-page.component').then(
                (m) => m.GlobalMetricsPageComponent,
              ),
          },
          {
            path: '',
            title: 'Configurations – AUTS',
            loadComponent: () =>
              import('@pages/configurations/pages/configurations-shell.component').then(
                (m) => m.ConfigurationsShellComponent,
              ),
            children: [
              {
                path: '',
                pathMatch: 'full',
                redirectTo: () => {
                  const userService = inject(UserService);
                  const role = userService.role();
                  if (hasRole(role, ADMIN_AND_DELIVERY_COACH)) return 'scoring-frameworks';
                  if (hasRole(role, ADMIN_AND_STAFFING)) return 'role-management';
                  return 'bonus-configuration';
                },
              },
              {
                path: 'scoring-frameworks',
                title: 'Scoring Frameworks – AUTS',
                canActivate: [roleGuard],
                data: { allowedRoles: ADMIN_AND_DELIVERY_COACH },
                loadComponent: () =>
                  import('@pages/configurations/pages/configurations-page.component').then(
                    (m) => m.ConfigurationsPageComponent,
                  ),
              },
              {
                path: 'role-management',
                title: 'Role Management – AUTS',
                canActivate: [roleGuard],
                data: { allowedRoles: ADMIN_AND_STAFFING },
                loadComponent: () =>
                  import('@pages/configurations/pages/role-management/role-management-page.component').then(
                    (m) => m.RoleManagementPageComponent,
                  ),
              },
              {
                path: 'bonus-configuration',
                title: 'Bonus Configuration – AUTS',
                canActivate: [roleGuard],
                data: { allowedRoles: ADMIN_DC_AND_STAFFING },
                loadComponent: () =>
                  import('@pages/configurations/pages/bonus-configuration/bonus-configuration-page.component').then(
                    (m) => m.BonusConfigurationPageComponent,
                  ),
              },
              {
                path: 'audit-log',
                title: 'Audit Log – AUTS',
                canActivate: [roleGuard],
                data: { allowedRoles: ADMIN_AND_DELIVERY_COACH },
                loadComponent: () =>
                  import('@pages/configurations/pages/audit-log/audit-log-page.component').then(
                    (m) => m.AuditLogPageComponent,
                  ),
              },
            ],
          },
        ],
      },
    ],
  },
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
  {
    path: '**',
    title: 'Error – AUTS',
    loadComponent: () =>
      import('@pages/auth/pages/error/auth-error-page.component').then(
        (m) => m.AuthErrorPageComponent,
      ),
  },
];
