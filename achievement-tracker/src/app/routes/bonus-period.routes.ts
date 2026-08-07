import { Routes } from '@angular/router';

export const BONUS_PERIOD_ROUTES: Routes = [
  {
    path: '',
    title: 'Utilization Period – AUTS',
    loadComponent: () =>
      import('@pages/bonus-period/bonus-period-list.component').then(
        (m) => m.BonusPeriodListComponent,
      ),
  },
  {
    path: ':id',
    title: 'Utilization Period Details – AUTS',
    loadComponent: () =>
      import('@pages/bonus-period/bonus-period-detail.component').then(
        (m) => m.BonusPeriodDetailComponent,
      ),
  },
];
