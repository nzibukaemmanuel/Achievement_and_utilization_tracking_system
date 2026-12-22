# State and Data

The 18 stores, the services behind them, and the GraphQL documents. For the big picture see
[architecture.md](architecture.md).

## 1. How the layers fit

| Layer | Folder | Responsibility |
|---|---|---|
| GraphQL documents | `src/graphql` | The query and mutation text, typed with `gql<Response, Vars>` |
| Services | `src/app/core/services/<domain>` | Call Apollo, keep server data in signals, expose `loading` |
| Stores | `src/app/store` | Screen state (filters, paging, modals) and derived lists, call services, raise success toasts |
| Pages and components | `src/app/pages` | Render signals, call store methods |

## 2. Stores

### The pattern

Every store is a plain `signalStore(...)` constant. There is no `providedIn`: a page component
provides its own instance, so state resets when the page is left.

```ts
@Component({
  selector: 'auts-bonus-period-list',
  providers: [BonusPeriodStore],
  ...
})
export class BonusPeriodListComponent {
  protected readonly store = inject(BonusPeriodStore);
}
```

| Feature | Used for |
|---|---|
| `withState<XState>({...})` | UI state only: `searchQuery`, `statusFilter`, `currentPage`, `pageSize`, `openMenuId`, modal flags, `pendingDeleteX` for confirmations. State types are mostly in `core/types/store.types.ts`. |
| `withComputed((store) => ...)` | Calls `inject(SomeService)` and exposes service signals (`loading`, the list) plus derived values: filtered list, `paginated...`, `totalPages`, `pageRangeEnd`, `pageNumbers` |
| `withMethods((store) => ...)` | Changes state with `patchState`. Async methods await a service call and then raise `toast.success(...)` or `toast.error(...)` |
| `withHooks({ onInit })` | Starts the first load, for example `inject(BonusPeriodService).loadIfNeeded()` |

Conventions seen across the stores:

- **Filters reset the page:** `setSearchQuery`, `filterByStatus` and the date range setters set
  `currentPage: 1`.
- **Pagination comes in two modes.** *Client-side:* `currentPage` is 1-based, `PAGE_SIZE` is 10
  (from `@helpers/pagination.utils`), the store slices the filtered list and `buildPageNumbers`
  produces the buttons. *Server-side:* `goToPage`, `nextPage`, `prevPage`, `setPageSize` re-fetch
  through the service (bonus calculator, bonus scores, form templates, PI).
- **Confirmations:** `openXConfirm(item)` stores the pending item, `confirmX()` and `cancelX()`
  resolve it, and the template shows the modal with `@if (store.pendingX())`.
- **Loading** is usually read from the service's `loading` signal. A few stores keep their own flags
  (`detailLoading`, `historyLoading`, `saving`, `isExporting`).

A minimal example (`bonus-period.store.ts`): state is `searchQuery`, `statusFilter`,
`dateRangeStart`, `dateRangeEnd`, `showCreateModal`, `openMenuId`, `currentPage` and
`pendingDeleteBonusPeriod`. It computes `filteredBonusPeriods`, `paginatedBonusPeriods`,
`totalPages`, `pageNumbers`, `piOptions` (completed PIs only) and `hasActiveFilters` (true when a
search, status or either date is set), and its methods call the `BonusPeriodService`.
`clearFilters()` resets the search, status and both dates in one step. It refuses to update a period that is not Upcoming or Active and to close one
that is not Finalized.

### Inventory

| Store | Purpose | Main services |
|---|---|---|
| `BonusCalculatorStore` | Bonus calculator: individual monthly scores, staffing view, cap editing, finalize, country filter | `BonusCalculatorService`, `BonusPeriodService`, `BonusScoresService`, `UserService` |
| `BonusSkipsStore` | The skipped-rows page: a period's skipped rows grouped, filtered by employee name and billability, and paged, and the Clock-IT re-sync for a skipped row | `BonusCalculatorService`, `BonusPeriodService`, `ClockItService` |
| `BonusConfigurationStore` | Seniority-level amounts and bonus eligibility (no state of its own) | `SeniorityLevelService`, `BonusConfigurationActionsService` |
| `BonusPeriodDetailStore` | One utilization period: client and internal tabs, cap history, add-project modal | `BonusPeriodService`, `PiService`, `ProjectsService`, and Apollo directly for the cap history |
| `BonusPeriodStore` | Utilization period list (example above) | `BonusPeriodService`, `PiService` |
| `BonusScoresStore` | Earned bonuses with search, project and country filters | `BonusScoresService`, `BonusPeriodService` |
| `ConfigurationsEditorStore` | Create or duplicate a scoring framework (metric weights) | `ScoringFrameworksService`, `GlobalMetricsService` |
| `ConfigurationsPageStore` | Scoring-framework list: search, status, activate, deactivate, delete, view modal | `ScoringFrameworksService` |
| `DashboardStore` | Dashboard tabs, view modes, selected period, country, export state. Builds the Bonus Expenditure tables, including `bonusMaxAmountCountryDetails` (one Max Amount table per country when "All" is selected, because the amounts are in different currencies) | `DashboardService`, `ThemeService`, `BonusExpenditureExportService` |
| `FormTemplatesStore` | Feedback templates and the builder: questions, publish, activate, versions | `FormTemplateService`, `QuestionService` |
| `GlobalMetricsStore` | Performance-metric catalogue: inline edit, activate, deactivate | `GlobalMetricsService` |
| `PiDetailStore` | PI detail page (about 70 state fields, the largest store): overview, projects, project scores, framework assignment, uploads, export, stability sync | `PiService`, `ScoringFrameworksService`, `ProjectsService`, `SonarProjectsService`, `ArmServicesService`, `ExcelService`, `ProjectScoresExportService`, `UploadPreviewStateService` |
| `PiObjectiveScoresStore` | Editable objective-score rows for one project | `PiService` |
| `PiUploadPreviewStore` | Preview, edit and save of an uploaded scores file | `UploadPreviewStateService`, `PiService` |
| `PiStore` | PI list | `PiService`, `ScoringFrameworksService`, `DashboardService` |
| `ProjectDetailStore` | Project detail: PI history, stakeholders, framework assignment scores | `ProjectsService`, `EmployeesService`, `StakeholdersService`, `ScoringFrameworksService` |
| `ResourcesStore` | Resources tabs with lazy tab loading and syncs | `ProjectsService`, `EmployeesService`, `ClockItService`, `SonarProjectsService`, `StakeholdersService`, `AuditLogService` |
| `RoleManagementStore` | User role assignment | `UserRoleService` |
| `ViewFrameworkModalStore` | View or edit a framework in a modal | `ScoringFrameworksService` |

## 3. Services

### The pattern

- Most are `@Injectable({ providedIn: 'root' })`. **The Resources services are not**: they use a
  plain `@Injectable()` and must be provided by a page. `ArmServicesService`, `ClockItService`,
  `EmployeesService`, `ProjectsService` and `SonarProjectsService` are provided by
  `resources-page.component.ts`; `ProjectsService`, `EmployeesService` and `StakeholdersService` are
  also provided where the project detail page needs them. If you inject one elsewhere, add it to that
  component's `providers`.
- State is `public readonly x = signal(...)`; private members start with `_`.
- `loadIfNeeded()` guards the first full load; `load()` always reloads.
- A query:

  ```ts
  this.loading.set(true);
  try {
    const { data } = await firstValueFrom(
      this._apollo.query<Res, Vars>({ query: X, variables, fetchPolicy: 'network-only' }),
    );
    this.items.set(data?.items.content ?? []);
  } finally {
    this.loading.set(false);
  }
  ```
- A mutation calls `this._apollo.mutate<Res, Vars>(...)`, throws if the expected field is missing,
  then patches the local signal with `update(...)`.
- Services do **not** show error toasts; the Apollo error link does (see
  [architecture.md](architecture.md)). To silence a toast for a call, set a `context` flag
  such as `silentForbidden`.

### Inventory

| Service | Purpose | Operations |
|---|---|---|
| `AuthService` | SSO sign-in, token cookies, refresh, logout (HTTP, not GraphQL) | none |
| `UserService` | Current user: `initialize`, `reload`, `role()`, `fullName()` | `GetCurrentUser` |
| `UserRoleService` | Role assignments (list, add, update, remove) | `GetUsers`, `CreateUser`, `UpdateUserRole`, `RemoveUserRole` |
| `PiService` | PI lifecycle, project and framework assignment, score submission and finalization, stability sync. Exports `FrameworkAssignmentRefusedError`, `FrameworkChangeBlockedError`, `FrameworkRemovalBlockedError` | `ListPiPeriods`, `GetPiPeriod`, `GetJustEndedPi`, `GetProjectPiObjectives`, `GetProjectScoresWithTargetAchievement`, `GetPiTargetAchievementExportData`, plus the PI mutations |
| `BonusPeriodService` | Utilization period CRUD, activation, close, PI and client-project assignment, finance approval, staffing caps | `BonusPeriods`, `BonusPeriod`, `JustEndedBonusPeriod`, `BonusPeriodFinanceApprovalLog`, and the bonus period mutations |
| `BonusCalculatorService` | Individual monthly scores, skipped rows, earned bonuses, cap override | `IndividualMonthlyScores`, `GetBonusComputeSkips`, `ComputeIndividualMonthlyScores`, `EarnedBonuses`, `MonthlyEarnedBonuses`, `OverrideBonusCap` |
| `BonusScoresService` | Earned bonus list, monthly breakdown, recompute | `EarnedBonuses`, `MonthlyEarnedBonuses`, `IndividualMonthlyScores`, `ComputeIndividualMonthlyScores` |
| `SeniorityLevelService` | Positions, amounts and bonus eligibility | `GetSeniorityLevels`, `UpdateSeniorityLevelBonusAmounts`, `UpdateSeniorityLevelBonusEligibility` |
| `BonusConfigurationActionsService` | Signal bridge (save and cancel counters, saving, editing) between the config page header and its content | none |
| `ScoringFrameworksService` | Scoring framework CRUD and activation | `GetScoringFrameworks`, `GetScoringFramework`, `GetScoringFrameworkMetrics`, `GetPiCodes`, `GetPiFrameworkIds`, plus create, update, delete, activate, deactivate |
| `GlobalMetricsService` | Performance-metric catalogue | `GetAllPerformanceMetrics`, `GetPerformanceMetricsPage`, `CreatePerformanceMetric`, `UpdatePerformanceMetric` |
| `FormTemplateService` | Feedback template lifecycle | `GetFormTemplates`, `GetFormTemplate`, and create, update, publish, activate, deactivate, delete, version |
| `QuestionService` | Template questions | `AddQuestion`, `UpdateQuestion`, `DeleteQuestion`, `ReorderQuestions` |
| `FormResponseService` | Form responses | `GetFormResponses`, `GetFormResponse` |
| `MyFeedbackInvitesService` | Survey invites for the signed-in user, response submission | `GetMyFeedbackInvites`, `GetMyFeedbackInvite`, `SubmitFeedbackResponse` |
| `DashboardService` | Dashboard summary, PI list, top projects, workforce trend, bonus expenditure, PI composition | `GetDashboardSummary`, `GetDashboardPiList`, `GetTopPerformingProjects`, `GetWorkforceTrend`, `GetBonusExpenditureReport`, `GetPiComposition` |
| `AuditLogService` | Audit log list, diff formatting, last sync info | `GetAuditLogs`, `LastSync` |
| `ProjectsService` (resources) | Projects, detail, framework history and assignment scores, sync. Exports `AssignmentNotFoundError` | `GetProjects`, `GetProjectDetail`, `ProjectScoringFrameworkHistory`, `ProjectFrameworkAssignmentDetails`, `FrameworkScoreHistory`, `SyncResources` |
| `EmployeesService` (resources) | Employees and assignments | `GetEmployees`, `GetAssignments` |
| `ClockItService` (resources) | Clock-IT entries and sync | `GetClockItEntries`, `SyncClockItEntries` |
| `SonarProjectsService` (resources) | Sonar projects, link, unlink, sync | `GetSonarProjects`, `LinkSonarProject`, `UnlinkSonarProject`, `TriggerSonarProjectSync` |
| `ArmServicesService` (resources) | ARM services list and sync | `GetArmServices`, `SyncArmServices` |
| `StakeholdersService` (resources) | Stakeholders | `GetStakeholders`, `CreateStakeholder`, `DeleteStakeholder`, attach and detach |
| `ExcelService` | Template download, export, file parsing (browser only) | none |
| `ProjectScoresExportService` | Excel and PDF export of PI project scores | none |
| `UtilizationBonusExportService` | Utilization bonus export | `utilizationBonusExport` |
| `BonusExpenditureExportService` | Excel, PDF, CSV export of the bonus expenditure report | none |
| `UploadPreviewStateService` | Holds the parsed upload between the modal and the preview page | none |
| `ThemeService` | Light, dark or system preference; toggles the `.dark` class | none |
| `SidebarUiService` | Sidebar collapsed and mobile drawer state | none |
| `ToastService` | `toasts` signal; `success`, `error`, `info`, `dismiss` | none |
| `RoleManagementActionsService` | Signal bridge for the role management page | none |

Two operations are called outside a service: `CapOverrideHistory` from `bonus-period-detail.store.ts`
and `SendFeedbackSurvey` from `pages/pi/send-survey-modal`.

## 4. GraphQL

### Typing convention

Each document is a constant with its response and variable types:

```ts
export const LIST_BONUS_PERIODS = gql<ListBonusPeriodsResponse, ListBonusPeriodsVars>`
  query BonusPeriods($input: BonusPeriodPageInput!) { ... }
`;
```

- `gql` comes from `apollo-angular`. Constants are `UPPER_SNAKE_CASE`; the GraphQL operation name is
  `PascalCase`.
- `XxxResponse` and `XxxVars` types live in `src/app/core/types/<domain>.types.ts` and are imported
  with `import type`.
- Shared shapes are in `core/types/gql-page.types.ts`: `PageMeta`, `GqlPage<T>` (`{ content, meta }`)
  and `PageInput` (`{ page, pageSize, sortBy, sortDirection }`). The backend page index is 0-based; the
  stores' `currentPage` is 1-based, and services convert.
- Some files define shared field strings (`AUDIT_LOG_FIELDS`, `INDIVIDUAL_MONTHLY_SCORE_FIELDS`,
  `MINIMAL_EMPLOYEE`, `PAGE_META`).

### Queries (`src/graphql/queries`)

| File | Operations |
|---|---|
| `arm-service.queries.ts` | `GetArmServices` |
| `audit-log.queries.ts` | `GetAuditLogs`, `LastSync` |
| `bonus-calculator.queries.ts` | `IndividualMonthlyScores`, `GetBonusComputeSkips` |
| `bonus-period.queries.ts` | `BonusPeriods`, `BonusPeriod`, `CapOverrideHistory`, `BonusPeriodFinanceApprovalLog`, `JustEndedBonusPeriod` |
| `bonus-scores.queries.ts` | `EarnedBonuses`, `MonthlyEarnedBonuses` |
| `configuration.queries.ts` | `GetAllPerformanceMetrics`, `GetPerformanceMetricsPage`, `GetScoringFrameworks`, `GetScoringFrameworkMetrics`, `GetScoringFramework`, `GetPiCodes`, `GetPiFrameworkIds` |
| `dashboard.queries.ts` | `GetDashboardSummary`, `GetDashboardPiList`, `GetTopPerformingProjects`, `GetWorkforceTrend`, `GetBonusExpenditureReport`, `GetPiComposition` |
| `feedback-invite.queries.ts` | `GetMyFeedbackInvites`, `GetMyFeedbackInvite` |
| `form-response.queries.ts` | `GetFormResponses`, `GetFormResponse` |
| `form-template.queries.ts` | `GetFormTemplates`, `GetFormTemplate` |
| `pi.queries.ts` | `ListPiPeriods`, `GetJustEndedPi`, `GetPiPeriod`, `GetProjectPiObjectives`, `GetProjectScoresWithTargetAchievement`, `GetPiTargetAchievementExportData` |
| `resource.queries.ts` | `GetEmployees`, `GetAssignments`, `GetProjects`, `GetProjectDetail`, `GetClockItEntries`, `GetPiPeriods`, `ProjectScoringFrameworkHistory`, `ProjectFrameworkAssignmentDetails`, `FrameworkScoreHistory` |
| `seniority-level.queries.ts` | `GetSeniorityLevels` |
| `sonar-project.queries.ts` | `GetSonarProjects` |
| `stakeholder.queries.ts` | `GetStakeholders` |
| `user.query.ts` | `GetCurrentUser`, `GetUsers`, `GetUser` |
| `utilization-bonus.queries.ts` | `utilizationBonusExport` |

### Mutations (`src/graphql/mutations`)

| File | Operations |
|---|---|
| `arm-service.mutations.ts` | `SyncArmServices` |
| `bonus-calculator.mutations.ts` | `ComputeIndividualMonthlyScores` |
| `bonus-period.mutations.ts` | `CreateBonusPeriod`, `UpdateBonusPeriod`, `DeleteBonusPeriod`, `FinalizeStaffingCaps`, `SubmitFinanceApproval`, `CloseBonusPeriod`, `AssignPiPeriodToBonusPeriod`, `UnassignPiPeriodFromBonusPeriod`, `AssignClientProjectsToBonusPeriod`, `UnassignClientProjectsFromBonusPeriod` |
| `bonus-scores.mutations.ts` | `OverrideBonusCap` |
| `configuration.mutations.ts` | `CreatePerformanceMetric`, `UpdatePerformanceMetric`, `CreateScoringFramework`, `UpdateScoringFramework`, `DeleteScoringFramework`, `ActivateScoringFramework`, `DeactivateScoringFramework` |
| `feedback-invite.mutations.ts` | `SubmitFeedbackResponse`, `SendFeedbackSurvey` |
| `form-template.mutations.ts` | `CreateFormTemplate`, `UpdateFormTemplate`, `PublishFormTemplate`, `CreateFormTemplateVersion`, `ActivateFormTemplate`, `DeactivateFormTemplate`, `DeleteFormTemplate`, `AddQuestion`, `UpdateQuestion`, `DeleteQuestion`, `ReorderQuestions` |
| `operational-stability.mutations.ts` | `SyncOperationalStability`, `SyncProjectOperationalStability` |
| `pi.mutations.ts` | `CreateNewPiPeriod`, `UpdatePiPeriod`, `DeletePiPeriod`, `FinalizePiPeriod`, `AssignFrameworksToPiPeriod`, `RemoveFrameworkFromPiPeriod`, `AssignProjectsToPiPeriod`, `UnassignProjectsFromPiPeriod`, `AssignFrameworkToProjects`, `SubmitProjectPiObjectiveScores`, `DeletePiObjectiveScore`, `FinalizeProjectScores`, `FinalizeAllProjectScores`, `ComputeProjectFeedbackScores`, `SubmitProjectMetricScores`, `SubmitBatchProjectMetricScores`, `SubmitBatchProjectPiObjectiveScores` |
| `resource.mutations.ts` | `SyncClockItEntries`, `SyncResources` |
| `seniority-level.mutations.ts` | `UpdateSeniorityLevelBonusAmounts`, `UpdateSeniorityLevelBonusEligibility` |
| `sonar-project.mutations.ts` | `LinkSonarProject`, `UnlinkSonarProject`, `TriggerSonarProjectSync` |
| `stakeholder.mutations.ts` | `CreateStakeholder`, `DeleteStakeholder`, `AttachStakeholderToProjects`, `DetachStakeholderFromProjects` |
| `user.mutations.ts` | `CreateUser`, `UpdateUserRole`, `RemoveUserRole` |

`SyncClockItEntries(from, to)` accepts an optional date range; without dates the backend picks a
default range. The old `piPeriodId` argument is deprecated and ignored by the backend.

## 5. Adding an operation

1. Add the types (`XxxResponse`, `XxxVars`) to `core/types/<domain>.types.ts`.
2. Add the document to `src/graphql/queries/<domain>.queries.ts` or `mutations/...`, typed with
   `gql<Response, Vars>`.
3. Wrap it in the domain service, setting `fetchPolicy: 'network-only'` for queries.
4. Expose any needed state through the store, and raise the success toast from the store.
5. Add the service and store tests (see [testing.md](testing.md)).
6. Check the backend schema for the exact field names (the frontend never generates types from it).
