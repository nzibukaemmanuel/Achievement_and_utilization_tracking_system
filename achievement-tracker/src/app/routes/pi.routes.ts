import { Routes } from '@angular/router';

export const PI_ROUTES: Routes = [
  {
    path: '',
    title: 'PI – AUTS',
    loadComponent: () => import('@pages/pi/pi-list.component').then((m) => m.PiListComponent),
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
    loadComponent: () => import('@pages/pi/pi-detail.component').then((m) => m.PiDetailComponent),
  },
];
