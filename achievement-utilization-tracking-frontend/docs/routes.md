# Routes

Every URL in the app. Routes are declared in `src/app/routes/app.routes.ts` and one
`<feature>.routes.ts` file per area, and all feature pages are lazy-loaded.

**Role abbreviations:** `ADMIN_DC` = Admin and Delivery Coach. `ADMIN_DC_STAFFING` = Admin, Delivery
Coach and Staffing. `ASF` = Admin, Staffing and Finance. `MANAGEMENT_ONLY` = Admin, Delivery Coach,
Staffing and Finance. See [auth-and-access-control.md](auth-and-access-control.md).

## Layout of the route tree

| Group | Wrapper | Guards |
|---|---|---|
| Authenticated app (`/`, dashboard, resources, pi, utilization-period, bonus-calculator, configurations) | `AppShellComponent` | `authGuard`, then `roleGuard` per area |
| Surveys and welcome (`/my-surveys`, `/welcome`) | none (no shell) | `authGuard` only |
| Sign-in and error (`/login`, `/error`) and the catch-all | none | none |

`/` redirects to the saved post-login URL, or to `/dashboard`.

## Route table

| Path | Page title | Component | Allowed roles |
|---|---|---|---|
| `/dashboard` | | `DashboardPageComponent` (redirects by role) | `MANAGEMENT_ONLY` |
| `/dashboard/overview` | Dashboard – AUTS | `OverviewTabComponent` | `ADMIN_DC` |
| `/dashboard/allocation-trends` | Dashboard – AUTS | `AllocationTrendsTabComponent` | Admin, Staffing |
| `/dashboard/bonus-expenditure` | Dashboard – AUTS | `BonusExpenditureTabComponent` | `ASF` |
| `/resources` | | `ResourcesPageComponent` (redirects to `projects`) | `ADMIN_DC_STAFFING` |
| `/resources/projects` | Resources – AUTS | `ProjectsTabComponent` | `ADMIN_DC_STAFFING` |
| `/resources/employees` | Resources – AUTS | `EmployeesTabComponent` | `ADMIN_DC_STAFFING` |
| `/resources/clock-it` | Resources – AUTS | `ClockItTabComponent` | Admin, Staffing |
| `/resources/sonar-projects` | Resources – AUTS | `SonarProjectsTabComponent` | `ADMIN_DC` |
| `/resources/arm-services` | Resources – AUTS | `ArmServicesTabComponent` | `ADMIN_DC_STAFFING` (tab shown to `ADMIN_DC`) |
| `/resources/stakeholders` | Resources – AUTS | `StakeholdersTabComponent` | `ADMIN_DC` |
| `/resources/projects/:id` | | `ProjectDetailPageComponent` | `ADMIN_DC_STAFFING` |
| `/pi` | PI – AUTS | `PiListComponent` | `ADMIN_DC` |
| `/pi/:id` | PI Details – AUTS | `PiDetailComponent` | `ADMIN_DC` |
| `/pi/:id/objective-scores` | PI Objective Scores – AUTS | `PiObjectiveScoresPageComponent` | `ADMIN_DC` |
| `/pi/:id/upload-preview` | Upload Preview – AUTS | `PiUploadPreviewPageComponent` | `ADMIN_DC` |
| `/pi/:id/objectives-submitted` | PI Objective Scores – AUTS | `PiObjectivesSubmittedPageComponent` | `ADMIN_DC` |
| `/utilization-period` | Utilization Period – AUTS | `BonusPeriodListComponent` | `ASF` |
| `/utilization-period/:id` | Utilization Period Details – AUTS | `BonusPeriodDetailComponent` | `ASF` (Cap Override History tab: Admin, Staffing) |
| `/bonus-calculator` | | redirects to `/bonus-calculator/staffing` | `ASF` |
| `/bonus-calculator/skipped/:bonusPeriodId` | Skipped Rows – AUTS | `BonusSkippedRowsPageComponent` | `ASF` |
| `/bonus-calculator/:view` | Bonus Calculator – AUTS | `BonusCalculatorPageComponent` | `ASF` |
| `/bonus-calculator/bonus-scores/finance` | Bonus Scores – AUTS | `BonusScoresPageComponent` | `ASF` |
| `/configurations` | Configurations – AUTS | `ConfigurationsShellComponent` (redirects by role) | `MANAGEMENT_ONLY` |
| `/configurations/scoring-frameworks` | Scoring Frameworks – AUTS | `ConfigurationsPageComponent` | `ADMIN_DC` |
| `/configurations/scoring-frameworks/create-new-framework` | New Scoring Framework – AUTS | `ConfigurationsEditorComponent` | Admin |
| `/configurations/global-metrics` | Global Metrics – AUTS | `GlobalMetricsPageComponent` | `ADMIN_DC` |
| `/configurations/feedback-templates` | Feedback Templates – AUTS | `FeedbackTemplatesPageComponent` | `ADMIN_DC` |
| `/configurations/feedback-templates/new` | New Feedback Template – AUTS | `FeedbackTemplateBuilderComponent` | `ADMIN_DC` |
| `/configurations/feedback-templates/:id` | Edit Feedback Template – AUTS | `FeedbackTemplateBuilderComponent` | `ADMIN_DC` |
| `/configurations/feedback-templates/:id/responses` | Feedback Responses – AUTS | `FeedbackTemplateResponsesPageComponent` | `ADMIN_DC` |
| `/configurations/role-management` | Role Management – AUTS | `RoleManagementPageComponent` | Admin, Staffing |
| `/configurations/bonus-configuration` | Bonus Configuration – AUTS | `BonusConfigurationPageComponent` | Admin, Staffing |
| `/configurations/audit-log` | Audit Log – AUTS | `AuditLogPageComponent` | `MANAGEMENT_ONLY` |
| `/my-surveys` | | `MySurveysPageComponent` | any signed-in user |
| `/my-surveys/:inviteId` | | `FeedbackSubmitPageComponent` | any signed-in user |
| `/welcome` | Welcome – AUTS | `WelcomePageComponent` | any signed-in user |
| `/login` | Sign In – AUTS | `SignInPageComponent` | none |
| `/error` | Error – AUTS | `AuthErrorPageComponent` | none |
| `**` | Page Not Found – AUTS | `NotFoundPageComponent` | none |

Notes:

- The standalone pages under `/configurations` (create-new-framework, global-metrics, feedback
  templates) sit outside the configurations shell but inherit the `MANAGEMENT_ONLY` parent guard,
  and each adds a tighter guard of its own.
- Default redirect from `/configurations`: Admin and Delivery Coach go to `scoring-frameworks`,
  Staffing to `role-management`, Finance to `audit-log`.
- Default redirect from `/dashboard`: Admin and Delivery Coach go to `overview`, Finance to
  `bonus-expenditure`, Staffing to `allocation-trends`.
- A role that is blocked is sent to its home route (see
  [auth-and-access-control.md](auth-and-access-control.md)).

## Query parameters and URL state

| Page | Parameters | Notes |
|---|---|---|
| `/bonus-calculator/:view` | `bonusPeriodId`, `search`, `month` (1 to 12), `country` (Ghana or Rwanda), `staffingView`, `page`, `pageSize` | Written with `replaceUrl`. Defaults are removed, invalid values are ignored. Parsed and built by `src/helpers/bonus-calculator-url.utils.ts`. |
| `/configurations/scoring-frameworks` | `search`, `status` (Active or Deactivated), `page`, `pageSize` | `src/helpers/framework-list-url.utils.ts` |
| `/configurations/scoring-frameworks/create-new-framework` | `duplicateFrom` (framework id) | Pre-loads a framework to duplicate |
| `/pi/:id` | `tab` (`overview`, `projects`, `project-scores`), `openUpload` (`project-scores` or `pi-objectives`) | `openUpload` opens the upload modal on arrival |
| `/pi/:id/objective-scores` | `projectId`, `projectName`, `tab` | |
| `/utilization-period/:id` | `tab` (`client`, `internal`, `cap-history`) | Not-allowed tabs are ignored |
| `/resources/sonar-projects` | `projectFilter`, `projectName`, `returnUrl` | Sent by the PI project score form to link a Sonar project, then returns to `returnUrl` |

## Adding a route

1. Add the page under `src/app/pages/<feature>/` and give it a `title`.
2. Register it in the feature's `*.routes.ts` with `loadComponent`, using `@pages/...` imports.
3. Add `canActivate: [roleGuard]` and `data: { allowedRoles: GROUP }` using a group from
   `@helpers/permissions`. Create a new group there only if none fits.
4. Update this table and the access matrix in
   [auth-and-access-control.md](auth-and-access-control.md).
5. `src/app/app.routes.spec.ts` checks that every lazy-loaded component resolves, so run the tests.
