import { Routes } from '@angular/router';
import { roleGuard } from '@core/guards/role.guard';
import { MANAGEMENT_ONLY } from '@helpers/permissions';

export const DASHBOARD_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'overview' },
  {
    path: 'overview',
    title: 'Dashboard – AUTS',
    loadComponent: () =>
      import('@pages/dashboard/components/overview-tab/overview-tab.component').then(
        (m) => m.OverviewTabComponent,
      ),
  },
  {
    path: 'allocation-trends',
    title: 'Dashboard – AUTS',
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
