import { Routes } from '@angular/router';
import { roleGuard } from '@core/guards/role.guard';
import { ADMIN_AND_DELIVERY_COACH, ADMIN_AND_STAFFING } from '@helpers/permissions';

export const RESOURCES_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'projects' },
  {
    path: 'projects',
    title: 'Resources – AUTS',
    loadComponent: () =>
      import('@pages/resources/components/projects-tab/projects-tab.component').then(
        (m) => m.ProjectsTabComponent,
      ),
  },
  {
    path: 'employees',
    title: 'Resources – AUTS',
    loadComponent: () =>
      import('@pages/resources/components/employees-tab/employees-tab.component').then(
        (m) => m.EmployeesTabComponent,
      ),
  },
  {
    path: 'clock-it',
    title: 'Resources – AUTS',
    canActivate: [roleGuard],
    data: { allowedRoles: ADMIN_AND_STAFFING },
    loadComponent: () =>
      import('@pages/resources/components/clock-it-tab/clock-it-tab.component').then(
        (m) => m.ClockItTabComponent,
      ),
  },
  {
    path: 'sonar-projects',
    title: 'Resources – AUTS',
    canActivate: [roleGuard],
    data: { allowedRoles: ADMIN_AND_DELIVERY_COACH },
    loadComponent: () =>
      import('@pages/resources/components/sonar-projects-tab/sonar-projects-tab.component').then(
        (m) => m.SonarProjectsTabComponent,
      ),
  },
  {
    path: 'arm-services',
    title: 'Resources – AUTS',
    loadComponent: () =>
      import('@pages/resources/components/arm-services-tab/arm-services-tab.component').then(
        (m) => m.ArmServicesTabComponent,
      ),
  },
  {
    path: 'stakeholders',
    title: 'Resources – AUTS',
    canActivate: [roleGuard],
    data: { allowedRoles: ADMIN_AND_DELIVERY_COACH },
    loadComponent: () =>
      import('@pages/resources/components/stakeholders-tab/stakeholders-tab.component').then(
        (m) => m.StakeholdersTabComponent,
      ),
  },
];
