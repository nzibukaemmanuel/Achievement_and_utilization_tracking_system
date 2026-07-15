import { Routes } from '@angular/router';

export const BONUS_CALCULATOR_ROUTES: Routes = [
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
];
