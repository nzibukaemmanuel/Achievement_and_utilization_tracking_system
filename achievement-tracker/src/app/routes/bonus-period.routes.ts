import { Routes } from '@angular/router';

export const BONUS_PERIOD_ROUTES: Routes = [
  {
    path: '',
    title: 'Bonus Period – AUTS',
    loadComponent: () =>
      import('@pages/bonus-period/bonus-period-list.component').then(
        (m) => m.BonusPeriodListComponent,
      ),
  },
  {
    path: ':id',
    title: 'Bonus Period Details – AUTS',
    loadComponent: () =>
      import('@pages/bonus-period/bonus-period-detail.component').then(
        (m) => m.BonusPeriodDetailComponent,
      ),
  },
];
