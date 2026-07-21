import { inject } from '@angular/core';
import { Routes } from '@angular/router';
import { roleGuard } from '@core/guards/role.guard';
import { UserService } from '@core/services/user/user.service';
import {
  ADMIN_AND_DELIVERY_COACH,
  ADMIN_DC_AND_STAFFING,
  FINANCE_ONLY,
  MANAGEMENT_ONLY,
  hasRole,
} from '@helpers/permissions';

export const DASHBOARD_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    // Each role defaults to its own first accessible tab — landing a role on
    // a tab it can't access (e.g. Finance/Staffing on Overview) is what left
    // their dashboard looking stale/erroring, since 'overview' now guards on
    // ADMIN_AND_DELIVERY_COACH.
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
    data: { allowedRoles: ADMIN_DC_AND_STAFFING },
    loadComponent: () =>
      import('@pages/dashboard/components/allocation-trends-tab/allocation-trends-tab.component').then(
        (m) => m.AllocationTrendsTabComponent,
      ),
  },
  {
    path: 'bonus-expenditure',
    title: 'Dashboard – AUTS',
    canActivate: [roleGuard],
    data: { allowedRoles: MANAGEMENT_ONLY },
    loadComponent: () =>
      import('@pages/dashboard/components/bonus-expenditure-tab/bonus-expenditure-tab.component').then(
        (m) => m.BonusExpenditureTabComponent,
      ),
  },
];
