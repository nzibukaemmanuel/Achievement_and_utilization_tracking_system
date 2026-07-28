import { inject } from '@angular/core';
import { Routes } from '@angular/router';
import { roleGuard } from '@core/guards/role.guard';
import { UserService } from '@core/services/user/user.service';
import {
  ADMIN_AND_DELIVERY_COACH,
  ADMIN_AND_STAFFING,
  ADMIN_STAFFING_AND_FINANCE,
  FINANCE_ONLY,
  hasRole,
} from '@helpers/permissions';

export const DASHBOARD_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',

    redirectTo: () => {
      const role = inject(UserService).role();
      if (hasRole(role, ADMIN_AND_DELIVERY_COACH)) return 'overview';
      if (hasRole(role, FINANCE_ONLY)) return 'bonus-expenditure';
      return 'allocation-trends';
    },
  },
  {
    path: 'overview',
    title: 'Dashboard – AUTS',
    canActivate: [roleGuard],
    data: { allowedRoles: ADMIN_AND_DELIVERY_COACH },
    loadComponent: () =>
      import('@pages/dashboard/components/overview-tab/overview-tab.component').then(
        (m) => m.OverviewTabComponent,
      ),
  },
  {
    path: 'allocation-trends',
    title: 'Dashboard – AUTS',
    canActivate: [roleGuard],
    data: { allowedRoles: ADMIN_AND_STAFFING },
    loadComponent: () =>
      import('@pages/dashboard/components/allocation-trends-tab/allocation-trends-tab.component').then(
        (m) => m.AllocationTrendsTabComponent,
      ),
  },
  {
    path: 'bonus-expenditure',
    title: 'Dashboard – AUTS',
    canActivate: [roleGuard],
    data: { allowedRoles: ADMIN_STAFFING_AND_FINANCE },
    loadComponent: () =>
      import('@pages/dashboard/components/bonus-expenditure-tab/bonus-expenditure-tab.component').then(
        (m) => m.BonusExpenditureTabComponent,
      ),
  },
];
