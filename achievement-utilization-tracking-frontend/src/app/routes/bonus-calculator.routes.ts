import { Routes } from '@angular/router';

export const BONUS_CALCULATOR_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'staffing',
  },
  {
    path: 'skipped/:bonusPeriodId',
    title: 'Skipped Rows – AUTS',
    loadComponent: () =>
      import('@pages/bonus-calculator/pages/bonus-skipped-rows-page.component').then(
        (m) => m.BonusSkippedRowsPageComponent,
      ),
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
    redirectTo: 'bonus-scores/finance',
  },
  {
    path: 'bonus-scores/finance',
    title: 'Bonus Scores – AUTS',
    loadComponent: () =>
      import('@pages/bonus-calculator/pages/bonus-scores-page.component').then(
        (m) => m.BonusScoresPageComponent,
      ),
  },
];
