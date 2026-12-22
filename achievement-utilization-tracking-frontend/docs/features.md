# Features

What each area of the app does, who can use it, and the rules the frontend enforces. URLs and
guards are in [routes.md](routes.md); the code behind each area is in
[state-and-data.md](state-and-data.md).

> The frontend applies the validations below to give fast feedback. The backend remains the
> authority and may reject more.

## Contents

1. [Glossary and statuses](#1-glossary-and-statuses)
2. [Dashboard](#2-dashboard)
3. [Resources](#3-resources)
4. [Program Increments (PI)](#4-program-increments-pi)
5. [Utilization periods](#5-utilization-periods)
6. [Bonus calculator](#6-bonus-calculator)
7. [Configurations](#7-configurations)
8. [Surveys, welcome and sign-in pages](#8-surveys-welcome-and-sign-in-pages)
9. [Exports and uploads](#9-exports-and-uploads)

---

## 1. Glossary and statuses

| Term | Meaning |
|---|---|
| **PI** | Program Increment: a period in which projects are scored. Code format `PI-YY.N`, for example `PI-26.1`. |
| **Utilization period / BP** | A quarter for which the utilization bonus is worked out. Called *bonus period* (`BonusPeriod`) in the code. Codes look like `BP-26.3`. |
| **Scoring framework** | A named set of metrics with weights that add up to 1.00, assigned to PIs and projects. |
| **Metric** | One scored dimension: PI Objectives, Operational Stability, Stakeholder Satisfaction, SonarQube, Security Rating, AI Usage. Target Achievement is the weighted result. |
| **Position** | A seniority level. Each has bonus amounts and a *bonus eligible* flag. |
| **Cap** | The maximum bonus for an employee in a month. Staffing can override it while a period is computing. |

### PI status

Values: `UPCOMING`, `ONGOING`, `COMPUTING`, `COMPLETED`.

| Status | Meaning in the UI | Available actions |
|---|---|---|
| Upcoming | Not started | Activate, edit, delete. Surveys cannot be sent or scored. |
| Ongoing | Running | Deactivate (back to Upcoming), edit |
| Computing | Awaiting finalization | Finalize (irreversible: locks objectives, capacity and assignments) |
| Completed | Final and read-only | View only. Edit scores, import and export, sync, add or remove projects and framework changes are disabled. |

The frontend never sets `COMPUTING`; that transition happens in the backend.

### Utilization period status

Values: `UPCOMING`, `ACTIVE`, `COMPUTING`, `FINANCE_REVIEW`, `FINALIZED`, `CLOSED`.

| Transition | Triggered by | Who |
|---|---|---|
| Upcoming → Active | "Activate" row action (list) | Admin, Staffing |
| Active → Computing | Backend (not set by the frontend) | |
| Computing → Finance Review | "Submit Approval" (bonus calculator, staffing view) | Admin, Staffing |
| Finance Review → Finalized | "Finalize Data" (bonus calculator, finance view) | Finance (and Admin in the finance view) |
| Finalized → Closed | "Close Period" row action (list) | Admin, Finance |

What the status unlocks:

- **Edit and Link to PI:** Upcoming or Active only. Dates are read-only when editing a period that
  is not Upcoming.
- **Delete:** Upcoming only.
- **Calculate Monthly Scores:** disabled from Finance Review onward.
- **Edit Cap Amount:** only while Computing, in the staffing view, on the Monthly Earned Bonus table.
- **Export Monthly Bonus:** only when Finalized or Closed.
- **Add Project (detail page):** blocked in Finance Review, Finalized and Closed.

### Scoring framework status

Values: `Active`, `Deactivated`. A framework can be activated only when it has metrics, includes
both mandatory metrics (**PI Objectives** and **Stakeholders Satisfaction**) and its weights add up to
exactly 1.00. It cannot be deactivated while a PI that is not completed uses it, and cannot be
deleted while any PI uses it.

### Other enums

| Enum | Values |
|---|---|
| Feedback invite | `PENDING`, `SUBMITTED`, `EXPIRED` |
| Feedback template | `DRAFT`, `PUBLISHED` (plus a separate active flag) |
| Question type | `SHORT_TEXT`, `LONG_TEXT`, `DROPDOWN`, `SINGLE_CHOICE`, `MATRIX`, `NPS` |
| Project status | `NOT_STARTED`, `IN_PROGRESS`, `COMPLETED` |
| Project type | External (shown as "Client") and Internal |
| Bonus eligibility (per score row) | `CLIENT_BILLABLE`, `CLIENT_NON_BILLABLE`, `INTERNAL_BILLABLE`, `INTERNAL_NON_BILLABLE` |
| Staffing view | `scores` (Monthly Project Scores), `bonuses` (Monthly Earned Bonus), `bonusScores` (Bonus Scores) |

### Bonus skip reasons

When the bonus calculation leaves a row out, it records why. Labels and hints come from
`src/helpers/bonus-skips.utils.ts`:

| Reason | Meaning |
|---|---|
| `NO_TARGET_ACHIEVEMENT` | The project has no computed Target Achievement |
| `NO_CLOCKIT_HOURS` | No Clock-IT entry for the employee and month |
| `NO_SENIORITY_LEVEL` | The employee has no seniority level for the month |
| `POSITION_NOT_ELIGIBLE` | The employee's position is not marked bonus eligible |
| `BILLABILITY_NOT_SET` | The assignment has no billability value |
| `BILLABILITY_UNKNOWN` | Billability is not `Billable` or `Not_Billable` |
| `LEVEL_AMOUNT_MISSING` | The position has no amount for the chosen eligibility |

---

## 2. Dashboard

Roles: `MANAGEMENT_ONLY`. Tabs are shown by role and the tab bar is hidden when a user has only one.
The header shows "Export report" only on the Bonus Expenditure tab.

| Tab | Roles | Content |
|---|---|---|
| **Overview** | Admin, Delivery Coach | Cards: Just Ended PI, Just Ended Bonus Period, Total Projects, Total Inactive PIs. Top N performing projects bar chart. BP composition. PI and BP filters. |
| **Allocation Trends** | Admin, Staffing | Filters: PI, BP, country, project types, positions. Cards: PI total headcount, total FTE, largest group. Headcount by month charts and an allocation detail table. |
| **Bonus Expenditure** | Admin, Staffing, Finance | Filters: PI or BP and country (Ghana, Rwanda). Mode toggle: Headcount, Bonus FTE, Max Amount. Cards: grand total bonus and bonus FTE, grouped by seniority and category. |

**Currencies are never added together.** Ghana amounts are in cedis (GHS) and Rwanda amounts in francs
(RF). With the country filter on "All", **Max Amount** mode therefore shows one table per country,
titled for example "Max Bonus Amount by Position. Ghana (GHS)", each with its own subtotals and grand
total. **Headcount** and **Bonus FTE** count people, so they stay as one combined table. With a single
country selected there is one table in every mode. The backend's report rows carry no country, so the
tables are built from the separate Ghana and Rwanda reports the page already fetches for the Grand
Total cards.

A Max Amount cell is what that group can earn in total (its FTE times the maximum bonus for the
level), not one person's rate, so each table's grand total equals the Grand Total card for the same
country.

Export of the Bonus Expenditure report: Excel, PDF or CSV, disabled until a period is selected. With
"All" countries the Max Amount part is split the same way: one sheet per country in Excel ("Max Amount
(Ghana)", "Max Amount (Rwanda)"), and one labelled section per country in PDF and CSV.
Store: `DashboardStore`. Service: `DashboardService`.

---

## 3. Resources

Roles: Admin, Delivery Coach, Staffing (some tabs narrower). The header action changes with the tab.

| Tab | Roles | Contents and actions |
|---|---|---|
| **Projects** | ADMIN_DC_STAFFING | Columns: Project, Project Type, Start, End. Search, type filter (All, Client, Internal), date range. Client rows open a detail modal; Internal rows open the project page. Header: **Sync Projects** (`SyncResources`). |
| **Employees** | ADMIN_DC_STAFFING | Columns: Employee, Position, Country. Search, position and country filters, employee detail and framework history modals. Header: **Sync Employees** (the same `SyncResources` mutation). |
| **Clock-IT Data** | Admin, Staffing | Columns: Employee, Project, Clock Date. Search, project and month and year filters. Header: start and end date pickers with **Sync Clock-IT**. Give both dates or neither (the backend then uses its default range). The start must not be after the end. |
| **Sonar Projects** | Admin, Delivery Coach | Search and filters. **Link Sonar Projects** starts a selection mode; rows can be unlinked and opened in Sonar. Header: **Sync Sonar Projects**. A deep link from the PI score form can link one project and return to the PI page. |
| **ARM Services** | tab shown to Admin, Delivery Coach | Columns: Service, Project, Last synced. Filters: search, project, PI. "Open in Grafana" when the service has a dashboard link. Header: **Sync Grafana Projects**. |
| **Stakeholders** | Admin, Delivery Coach | Search, **Manage Projects** and **Delete** per row, **Add Stakeholder**. The email must look like `firstname.lastname@amalitech.com` and must not already exist. |

### Project detail page

`/resources/projects/:id`: status badge, cards (Project Type, Client Name, Duration, Employees
Onboard, Stakeholders on Board). The **Manage** stakeholders button is shown only to Admin and
Delivery Coach and only for Internal projects. Tabs: **Program Increment** (framework assignment
history; clicking a row opens the assignment details, scores and replaced frameworks) and
**Stakeholders**.

The assignment card can be narrowed down. Search matches a framework name (current or replaced),
the PI name, a metric name or a metric score. The metric filter takes several metrics, and the
**Min score** and **Max score** fields keep only metrics scored within the range (unscored metrics
are left out once a bound is set). Everything combines; each active filter shows as a chip that
clears it, **Reset all** clears them together, and one message shows when nothing matches. Filters
only change what the card shows, not the stored history.

Stores: `ResourcesStore`, `ProjectDetailStore`.

---

## 4. Program Increments (PI)

Roles: Admin and Delivery Coach.

### PI list

Columns: Name, Start Date, End Date, status badge. Search by name and status filter.

**Create or edit a PI** (modal):

| Field | Rules |
|---|---|
| Code | `PI-YY.N` (for example `PI-26.2`), automatically upper-cased and trimmed, must be unique |
| Start and end date | Cannot be equal, start must be before end |
| Scoring frameworks | One or more (multi-select), at least one required, only **Active** frameworks are offered. The first is the primary, all are sent as `scoringFrameworkIds`. |

Editing shows an inline error if the backend refuses to remove a framework that is still assigned
to projects in the PI. Row actions follow the status table in section 1. Activating or deactivating
a PI refreshes the dashboard's active PI.

### PI detail page

Tabs (kept in `?tab=`): **Overview**, **Projects**, **Project Scores**.

**Overview:** cards (Program Increment, Total Projects, Scoring Frameworks) and a framework table.
Actions: assign a framework to projects, view its metrics, remove it (disabled while any project
uses it). Framework management is limited to Admin and Delivery Coach and only while the PI is not
completed.

**Projects:** search and a framework filter ("All", "No scoring framework", or one framework).
**Add Project** opens a modal to pick projects and a framework. Row actions (not available once the
PI is completed unless noted):

- Edit or view project scores and PI objective scores (Internal projects, `DELIVERY_COACH_ONLY` group).
- **Compute Score** for the project.
- **Assign or Replace Scoring Framework.**
- View scoring metrics (always).
- **Remove Project.**

**Project Scores:** a table with one column per metric, search, framework filter, and **Manage
Columns**. Metrics: PI Objectives, Operational Stability, Stakeholder Satisfaction, SonarQube,
Security Rating, AI Usage, Target Achievement.

| Header action | What it does |
|---|---|
| **Survey Actions** | *Send Survey* and *Compute Survey Score*. Disabled while the PI is Upcoming or Completed. |
| **Import / Export** | Upload or download the project scores template and the PI objectives template. Disabled when the PI is completed or has no projects. |
| **Edit Scores** | Inline editing, then **Save Scores** or **Cancel**. Each score must be a number from 0 to 100. |
| **Sync Services** | Syncs Operational Stability for all projects from the SLA Monitor. A toast summarises successes, partial results and failures. |
| **Compute All** | Computes Target Achievement for all projects. Projects with no framework or missing scores are skipped, and a toast lists which and why. |
| **Export** | Excel or PDF of computed scores, only when computed scores exist. Applies the current framework filter and search. |

Per project, the score form also offers: a link to the project's Sonar projects, a Grafana
stability link, a link to feedback responses, and a **fetch from SLA Monitor** button. If a typed
stability score differs from the synced one, a modal asks which to keep.

The Grafana link is built from `environment.stabilityDashboardUrl` or the project's service
dashboards, with the PI start and end as the time range (`src/helpers/stability-dashboard.utils.ts`).

### Send Survey

From the Project Scores tab. It uses the single **active** feedback template and notifies the
stakeholders of the projects in the PI. It errors with "No active template" (activate one under
Configurations first) or "No stakeholders on this PI can be notified yet". A result that begins
"Sent 0" shows as an info toast.

### PI objective scores page

`/pi/:id/objective-scores?projectId=...`: editable rows with Title, Description, Business Value,
Business Value Rank and Objective Score. Rank must be greater than 0 and at most 10; score from 0
to 100. Rows can be added and deleted (with confirmation). Read-only when the PI is Completed.

---

## 5. Utilization periods

Roles: Admin, Staffing, Finance.

### List

Columns: Name, Start Date, End Date, status badge. Filters: search by name, status, and a start and
end date range. Pagination and page size.

**Date range filter:** the two month pickers keep periods that overlap the chosen range. They limit
each other: once a start month is chosen, earlier months are disabled in the End Date picker, and
once an end month is chosen, later months are disabled in the Start date picker. The same month is
allowed for both, and clearing a date lifts the limit.

**Empty and no-result states:**

| Situation | What shows |
|---|---|
| No utilization periods exist at all | "Nothing Here Yet – You haven't added any Utilization Periods…" |
| A search, status filter or date range matches nothing, but periods exist | "No Results Found" with a **Clear filters** button. A search names the text, for example `No utilization periods match "zzzz"`. |

**Clear filters** resets the search box, the status filter and both date pickers, and returns to page 1.

**Row actions:**

| Action | Status needed | Roles |
|---|---|---|
| View | any | all with access |
| Edit | Upcoming or Active | Admin, Staffing |
| Link to PI | Upcoming or Active | Admin, Staffing |
| Activate | Upcoming | Admin, Staffing |
| Close Period | Finalized | Admin, Finance |
| Delete (with confirmation) | Upcoming | Admin, Staffing |

**Create or edit** (the **Create Bonus Period** button is shown to Admin and Staffing):

- Dates must fall in a **fixed quarter**: Dec–Feb, Mar–May, Jun–Aug or Sep–Nov. Choosing a start
  date fills the end date with the last day of that quarter (a December start ends in the next year).
- Start and end cannot be the same, start must be before end, and the period must not overlap an
  existing one (the period being edited is ignored).
- Only the months are validated, not the day of the month.
- Save stays disabled until something changes.

**Link to PI:** a modal with a dropdown of **completed** PIs. Choosing none unlinks the current PI.
Server errors are shown inline.

### Detail

`/utilization-period/:id`: breadcrumb, status badge, summary (period range, created, author, linked
PI, total projects). Tabs (kept in `?tab=`):

| Tab | Roles | Content |
|---|---|---|
| Client Projects | Admin, Staffing, Finance | Project and Target Achievement, paginated |
| Internal Projects | Admin, Staffing, Finance | Project and Target Achievement, paginated |
| Cap Override History | Admin, Staffing | Employee, Old Cap, New Cap, Affected Month, Actor, Applied At. Searchable, server-paged. |

**Add Project** (Admin, Staffing) lists in-progress client projects to assign to the period. Projects
that cannot be assigned raise a "not assignable" toast. Blocked statuses are listed in section 1.

---

## 6. Bonus calculator

Roles: Admin, Staffing, Finance. `/bonus-calculator/:view`, where `view` is `staffing` (default) or
`finance`. A Finance user always sees the finance view; Admin gets both through tabs; a Staffing
user who opens `/finance` still sees the staffing view.

If no `bonusPeriodId` is in the URL, the page selects the "just ended" period.

### Staffing view

A dropdown switches the table: **Monthly Earned Bonus** (default), **Monthly Project Scores**,
**Bonus Scores**. Filters: search by name or project, bonus period, month, country (All, Ghana,
Rwanda). The country filter is applied in the browser because the API has none, so all pages are
loaded and paged locally while it is set.

| Action | Rules |
|---|---|
| **Calculate Monthly Scores** | Runs `ComputeIndividualMonthlyScores`. Disabled with no period selected, while computing, and from Finance Review onward. A toast reports skipped rows. |
| **View skipped (n)** | Opens the skipped-rows page for the period (see below). |
| **Edit Cap Amount** | Admin, Staffing; period Computing; Monthly Earned Bonus table. Each changed cap must be a number greater than 0. Saves with `OverrideBonusCap`. |
| **Submit Approval** | Admin, Staffing; period Computing. Confirm "Max Bonus Caps can't be edited after submitting", then `FinalizeStaffingCaps`. |

Clicking a Bonus Scores row opens a detail modal with the seniority level and total score.

#### Skipped rows page

`/bonus-calculator/skipped/:bonusPeriodId`, "Skipped from the calculation", lists the rows the last
calculation left out, in the shared table. It keeps the employee search and the Billability status
filter (Not Set or Not recognised only, which match the rows skipped for those two billability reasons), and shows "No skipped rows match." when they match nothing.

**Tabs.** Under the explanation sit an **All** tab and one tab per skip reason that has rows, each
with its count, e.g. "No Clock-IT hours (12)". The tabs follow the data: a reason with no rows has no
tab, and the page opens on All. A reason tab shows only that reason's rows and the hint for fixing
it. The search and Billability filter apply inside the active tab, and changing tab goes back to
page 1.

**Columns follow the data.** Employee and Project always show. Reason shows only on the All tab (a
reason tab already says why, so it shows Detail instead, only when a row has one). Dates shows only when a row on screen names a month.

| Column | Shows |
|---|---|
| Employee | The employee's name |
| Project | The project's name |
| Reason | The reason in red, followed in brackets by the position, level or unrecognised billability value for the reasons that have one, with its hint underneath (All tab only) |
| Detail | The same position, level or billability value, as its own column on a reason tab where rows have one |
| Dates | The first and last skipped month as MM/YYYY - MM/YYYY (a single month shows as MM/YYYY); "—" when the whole project was skipped |

Rows are grouped by employee, project, reason and detail, with their months combined into one Dates cell.
The table is paged, ten rows at a time by default (10, 25, 50 or 100 per page), with the shared
pagination bar under it; the bar is hidden when every row fits on one page. A new search, filter,
tab or period starts on page 1. The header stays in view while the rows scroll, and on a narrow
screen the table scrolls sideways inside its own box.

**Re-sync** is a button at the top of the page, beside Back to Bonus Calculation, with a start and
an end date picker before it. They show on the All tab and the No Clock-IT hours tab, when they hold
rows skipped for `NO_CLOCKIT_HOURS`. The pickers start on the dates that cover those rows' skipped
months (the first day of the earliest month to the last day of the latest, or the bonus period's
dates when none names a month); change either one to sync a different interval. Clearing a date puts
the default back, changing tab or period drops the picked dates, and the button is disabled with a
hint while the start is after the end. Re-sync runs one Clock-IT sync (the same
`SyncClockItEntries` mutation as the Resources page) for the interval shown. The Clock-IT sync takes
a date range, not a project, so it covers every project in that range, and the backend runs it in
batches, so entries can appear after a short delay. While it runs the button shows a loading state
and repeat clicks are ignored; a toast reports success or failure. A re-sync does not recalculate
anything: run **Calculate Monthly Scores** again afterwards.

### Finance view

Same filters, without the staffing-view dropdown. Shows monthly scores with a bonus-eligibility
badge, and "Last calculated" until the period reaches Finance Review.

- **Finalize Data** appears from Finance Review onward and is disabled once Finalized or Closed. A
  confirm leads to `SubmitFinanceApproval`.
- When Finalized or Closed, a green banner shows who finalized the data and when.
- Clicking an employee opens the monthly bonus breakdown.
- **Export Monthly Bonus** (Excel or PDF) is enabled only when the period is Finalized or Closed.
  Files are named `utilization-bonus-{code}.xlsx` and `.pdf`.

### Bonus Scores page

`/bonus-calculator/bonus-scores/finance`: search, period and country filters, a table with a detail
modal. See [known-issues.md](known-issues.md): nothing in the UI links to it.

---

## 7. Configurations

Roles: `MANAGEMENT_ONLY`; tabs are shown by role. Header buttons change with the tab.

### Scoring frameworks (Admin, Delivery Coach)

- **List:** Scoring Framework, Created At, Created By, status. Search, status filter, pagination,
  with the filters kept in the URL.
- **Row actions:** View (shows metrics), Duplicate (Admin), Activate and Deactivate (Admin, Delivery
  Coach), Delete (Admin). Rules for activate, deactivate and delete are in section 1.
- **Create framework** (Admin): pick metrics from a dropdown, set weights. PI Objectives and
  Stakeholders Satisfaction cannot be removed. Weights must be non-negative, there must be at least
  one metric, and the total must equal exactly 1.00. Saving asks for a name. `?duplicateFrom=<id>`
  pre-fills the editor from an existing framework.

### Global metrics (Admin, Delivery Coach)

Search, status filter, **Create Global Metric**, inline-editable names. The two mandatory metrics
cannot be deactivated or changed (the backend refuses). Misspelled known names (PI Objectives,
Stakeholders Satisfaction, Operation Stability, SonarQube Report, Security Rating) are flagged with a
suggestion, because the backend looks these up by name.

### Feedback templates (Admin, Delivery Coach)

- **List:** Title, Version (`v{n}`), Availability, Created By, Created At, status. Filters: status
  and availability.
- **Row actions:** Preview, View Responses (not Draft), Edit, Publish (Draft), New Version
  (Published), Activate (Published, not active), Deactivate (active), Delete (Draft only).
- **Publish** locks the structure: afterwards questions cannot be added, deleted or reconfigured;
  only labels, help text and order can change.
- **Builder:** a title is required, description optional. Questions are added, edited, reordered and
  deleted through a modal and previewed in a preview modal. The structure is locked when the status is
  not Draft.
- **Responses page:** search by stakeholder or project, a PI filter, a response detail modal.

### Role management (Admin, Staffing)

User table with search and a role filter (Admin, Delivery Coach, Staffing Team, Finance, Employee).
**Add User** (email and role, with a duplicate check) is shown to Admin. Roles are changed or removed
from the row.

### Bonus configuration (Admin, Staffing)

Positions grouped by country, with a country filter. Columns: Client Billable, Client Non-Billable,
Internal Approved amounts and **Bonus Eligible**.

- **Amounts:** click **Edit Amounts**, change values, then **Save changes** or **Cancel**. Each amount
  is required, a whole number, not negative, and at most 99,999,999. A currency code is shown per country.
- **Bonus Eligible:** Admin and Staffing see a switch that **saves immediately** (no Edit mode).
  It flips at once and returns to its previous value with an error toast if the save fails. Other roles
  see Yes or No. A position that is not eligible is skipped in the bonus calculation as
  `POSITION_NOT_ELIGIBLE`. New positions from the resource sync start as not eligible, except the five
  standard ones (Junior Associate, Associate, Senior Associate, Expert, Principal). The change applies
  from the next calculation and is written to the audit log.

### Audit log (Admin, Delivery Coach, Staffing, Finance)

Filters: search by name, action (Create, Update, Delete, Approve, Compute, Ingest, Revert, Access,
Notify), entity type, and a start and end date. Rows expand to show a before and after diff. The
entity type list depends on the role:

| Role | Entity types offered |
|---|---|
| Delivery Coach | Operational Stability Sync, ARM Service Sync, Performance Metric, Metric Configuration, Scoring Framework, PI Period, PI Objective, Project Metric Score, Project Target Achievement, Project, Sonar Project, Batch Import Record |
| Staffing | Resource Sync, Clock-IT Sync, Project, User, Seniority Level, Monthly Workforce Summary, Earned Bonus, Monthly Earned Bonus, Bonus Period, Cap Override, Individual Monthly Score, Bonus Email |
| Finance | Max Salary, Bonus Period, Bonus Email |
| Admin | All |

Labels live in `src/app/core/data/audit-log.data.ts`.

---

## 8. Surveys, welcome and sign-in pages

- **My Surveys** (`/my-surveys`, outside the shell): the home page of the Stakeholder role. A status
  filter (Pending by default, Submitted, Expired, All) and a card per invite showing the template, status
  and "project · PI". **Start Survey** appears only for pending invites.
- **Survey form** (`/my-surveys/:inviteId`): renders the template's questions through
  `FormRendererComponent`. **Submit Survey** validates first; an invalid form marks every field
  touched and does not submit. On success a confirmation offers "Go to Home" and "Done".
- **Welcome** (`/welcome`): the home page of the Employee role. A static explanation of AUTS, with
  the content in `src/app/core/data/welcome-page.data.ts`.
- **Sign in** (`/login`): one "Sign in with Microsoft" button that starts the SSO flow.
- **Error** (`/error`): a retry button reloads the page. **Not found** goes back one step.

---

## 9. Exports and uploads

| Export | Formats | Where |
|---|---|---|
| Monthly bonus | `.xlsx`, `.pdf` | Bonus calculator, finance view (Finalized or Closed periods) |
| PI project scores | `.xlsx`, `.pdf` | PI detail, Project Scores tab |
| Bonus expenditure | `.xlsx`, `.pdf`, `.csv` | Dashboard, Bonus Expenditure tab |

### Uploading scores

Two Excel templates exist: `project-scores-template.xlsx` (Project ID, Project Name, one column per
metric other than PI Objectives and Stakeholders Satisfaction, one row per Internal project) and
`pi-objectives-template.xlsx` (Project ID, Project Name, Title, Description, Business Value,
Business Value Rank, Objective Score).

1. In the upload modal choose a `.xlsx`, `.xls` or `.csv` file. It is parsed in the browser
   (`ExcelService`). An empty or unreadable file shows an error pointing to the template.
2. The parsed data goes to the **Upload Preview** page (`/pi/:id/upload-preview`) where values can be
   edited, the file changed, and each row shows *Ready* or *Error*.
   - Metric scores: numbers from 0 to 100.
   - PI objectives: Business Value Rank from 1 to 10; Objective Score from 0 to 100 and optional
     (a trailing `%` is removed).
3. **Save** sends a batch mutation. Row-level backend errors are listed. A **Scores Already Exist**
   dialog appears if scores are already stored, and a **Duplicate File Detected** dialog appears when
   the backend returns `DUPLICATE_FILE_UPLOAD` (the user may force the upload).
4. After a successful PI objectives upload, `/pi/:id/objectives-submitted` lists the submitted rows
   and offers a re-upload.
