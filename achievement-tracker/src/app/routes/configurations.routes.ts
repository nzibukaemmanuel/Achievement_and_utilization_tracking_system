import { inject } from '@angular/core';
import { Routes } from '@angular/router';
import { roleGuard } from '@core/guards/role.guard';
import { UserService } from '@core/services/user/user.service';
import {
  ADMIN_AND_DELIVERY_COACH,
  ADMIN_AND_STAFFING,
  ADMIN_DC_AND_STAFFING,
  ADMIN_DELIVERY_COACH_AND_FINANCE,
  FINANCE_ONLY,
  hasRole,
} from '@helpers/permissions';

export const CONFIGURATIONS_ROUTES: Routes = [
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
    path: 'feedback-templates/new',
    title: 'New Feedback Template – AUTS',
    canActivate: [roleGuard],
    data: { allowedRoles: ADMIN_AND_DELIVERY_COACH, isNew: true },
    loadComponent: () =>
      import('@pages/configurations/pages/feedback-template-builder.component').then(
        (m) => m.FeedbackTemplateBuilderComponent,
      ),
  },
  {
    path: 'feedback-templates/:id',
    title: 'Edit Feedback Template – AUTS',
    canActivate: [roleGuard],
    data: { allowedRoles: ADMIN_AND_DELIVERY_COACH },
    loadComponent: () =>
      import('@pages/configurations/pages/feedback-template-builder.component').then(
        (m) => m.FeedbackTemplateBuilderComponent,
      ),
  },
  {
    path: 'feedback-templates/:id/responses',
    title: 'Feedback Responses – AUTS',
    canActivate: [roleGuard],
    data: { allowedRoles: ADMIN_AND_DELIVERY_COACH },
    loadComponent: () =>
      import('@pages/configurations/pages/feedback-template-responses-page.component').then(
        (m) => m.FeedbackTemplateResponsesPageComponent,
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
          if (hasRole(role, FINANCE_ONLY)) return 'audit-log';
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
        path: 'feedback-templates',
        title: 'Feedback Templates – AUTS',
        canActivate: [roleGuard],
        data: { allowedRoles: ADMIN_AND_DELIVERY_COACH },
        loadComponent: () =>
          import('@pages/configurations/pages/feedback-templates-page.component').then(
            (m) => m.FeedbackTemplatesPageComponent,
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
        data: { allowedRoles: ADMIN_DELIVERY_COACH_AND_FINANCE },
        loadComponent: () =>
          import('@pages/configurations/pages/audit-log/audit-log-page.component').then(
            (m) => m.AuditLogPageComponent,
          ),
      },
    ],
  },
];
