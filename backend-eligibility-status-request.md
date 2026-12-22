# Backend request: employee eligibility status for bonus calculation

Hi team,

The frontend is ready to show and filter on an employee's eligibility status, but the backend doesn't expose it yet. I read the current `develop` (after PR #376) against the user story. Below are the decisions we have made, what the frontend expects, what is already there, what is missing, and the few questions that are still open.

## User story

> As AUTS, I want to use an employee's eligibility status when calculating their bonus, so that the appropriate bonus amount is applied based on the employee's eligibility.

Acceptance criteria:

- AUTS retrieves the employee's eligibility status from the employee details.
- Client projects are treated as billable projects.
- An employee staffed on a client project can have either Client Billable or Client Non-Billable eligibility.
- The employee's eligibility status is not determined by the project.
- The employee's eligibility status determines the applicable bonus amount.
- Two employees staffed on the same client project can have different eligibility statuses.
- AUTS uses the eligibility status together with the project's calculated score and the employee's assignment capacity when calculating the bonus.
- The eligibility status used for a bonus calculation is retained on the calculation record for auditability.

## Decisions

1. **Source:** the eligibility status comes from the external employee details that we already sync. It is a property of the employee, not of the project or the assignment.
2. **Enum values:** `CLIENT` and `CLIENT_NON_BILLABLE`. The frontend keeps `CLIENT` (shown as "Client Billable"), because it is also the key used by the dashboard project categories. The backend's existing `CLIENT_BILLABLE` would be replaced by `CLIENT` for this field.
3. **Field name:** `eligibilityStatus`, nullable. A `null` value is shown as "Not Set".

## What the frontend expects

One nullable field, `eligibilityStatus`, of the enum above, in these places:

| Place | Where the field sits |
|---|---|
| `employees` query (`GET_EMPLOYEES`) | On each `content` item of `EmployeePage`, next to `fullName`, `seniorityLevel` and `country`. |
| Individual monthly score records | Next to `seniorityLevel`, `score`, `maxBonus` and `weightedAmount`. This covers the bonus calculator query and the compute mutation. |
| Bonus scores query and mutation | Both the individual monthly score records and the monthly earned bonus records (next to `amount`, `maxBonus`, `seniorityLevel`). |

On calculation records the value is the status used when the bonus was calculated, saved with the record.

Right now a temporary mock link in the frontend strips this field from requests and adds fake values to responses. It will be removed once the real field exists.

## What the backend already has

- `IndividualMonthlyScore.bonusEligibility` is saved on each calculation record (migration 033, set in `IndividualMonthlyScoreServiceImpl`). This covers the audit requirement, but under a different name and with different values.
- `SeniorityLevel` has `clientBillableAmt` and `clientNonBillableAmt`, so the amounts for both statuses are available.
- Score and capacity already feed the calculation.

## Gaps

1. **No employee-level status.** The `Employee` GraphQL type (`resource.graphqls`) and the `Employee` model have no eligibility field.
2. **Not read from the employee details.** `ExternalEmployeeDto` has no eligibility field. The only billability value synced is `billability_status` on `ExternalProjectStaffDto`, which is stored as `assignment.billabilityStatus`.
3. **The calculation reads the wrong input.** `MaxBonusResolver.resolve` uses the project type and the assignment's billability. It should use the employee's status and not depend on the project.
4. **Client projects are not always billable.** A client project can currently resolve to `CLIENT_NON_BILLABLE` through the assignment's billability.
5. **Naming and values differ.** The backend has `bonusEligibility` with `CLIENT_BILLABLE`, `CLIENT_NON_BILLABLE`, `INTERNAL_BILLABLE` and `INTERNAL_NON_BILLABLE`. The frontend uses `eligibilityStatus` with `CLIENT` and `CLIENT_NON_BILLABLE`.

## Suggested backend work

- Add the employee-level status to the `Employee` model with a migration.
- Read it from the external employee details in the sync (add the field to `ExternalEmployeeDto`) and map it to `CLIENT` and `CLIENT_NON_BILLABLE`.
- Expose `eligibilityStatus` on the `Employee` GraphQL type.
- Change the bonus cap resolution to use the employee's status. Client projects count as billable.
- Expose `eligibilityStatus` on the individual monthly score and monthly earned bonus types, saved at calculation time.
- Tell us when it is on `develop` so the frontend can drop the mock.

## Open questions

1. **External payload:** does the external employee payload already expose the status? If so, what is the field name and what values does it send? If not, the external system needs the field first.
2. **Missing or unknown value:** if an employee has no status, or the value is not recognised, should the calculation be blocked with a clear message, or skipped?
3. **Internal projects:** the story only covers client projects. Should the internal billable and non-billable values stay on the calculation record, or be dropped?
4. **Existing records:** what should old calculation records show for `eligibilityStatus`? Null, or a value mapped from `bonusEligibility`?

Thanks!
