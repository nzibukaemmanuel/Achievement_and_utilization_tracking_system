# Backend request: automatic sync of Operational Stability metrics

Hi team,

The frontend is planning an Operational Stability tab on the Resources page (table, sync status, manual sync, review of changed values). The backend does not expose any of this yet: there is no operational stability type, query or mutation in `src/main/resources/graphql`. Below are the story, what the frontend expects, and the open questions.

## User story

> As a Delivery Coach, I want Operational Stability metrics to be automatically retrieved for each project from the organization's SLA monitoring tools, so that project performance is available for PI score and bonus calculations without manual data entry.

Acceptance criteria:

- The system automatically synchronizes Operational Stability metrics for all eligible projects at the configured interval.
- Authorized users can manually trigger a synchronization for one project or all projects.
- Duplicate project records are not created on re-sync.
- If a re-sync returns a changed value for a project that has already been used in a finalized PI score or bonus calculation, the change is flagged for review rather than silently overwriting the prior value.
- If synchronization fails for some projects but succeeds for others, only the affected projects are flagged as failed; successful projects are unaffected.
- The latest synchronization timestamp is recorded per project.

## What the frontend expects

### Enums

```graphql
enum OperationalStabilitySyncStatus { SUCCESS FAILED PENDING }
enum OperationalStabilityReviewStatus { NONE NEEDS_REVIEW ACCEPTED REJECTED }
```

### Type

```graphql
type OperationalStability {
  id: ID!
  project: Project!            # id, name
  value: Float                 # percentage, e.g. 99.95. Null if never synced.
  syncStatus: OperationalStabilitySyncStatus!
  lastSyncedAt: DateTime       # last successful sync
  lastAttemptAt: DateTime      # last attempt, successful or not
  errorMessage: String         # set when syncStatus is FAILED
  reviewStatus: OperationalStabilityReviewStatus!
  pendingValue: Float          # the new value waiting for review, when NEEDS_REVIEW
  usedInFinalizedScore: Boolean!
}
```

### Query

```graphql
operationalStabilities(input: OperationalStabilityPageInput!): OperationalStabilityPage!
```

`OperationalStabilityPageInput`: `name` (project name search), `piPeriodId`, `syncStatus`, `reviewStatus`, `page { page pageSize }`. `OperationalStabilityPage` has `content` and `meta { totalElements totalPages currentPage }`, like `sonarProjects`.

### Mutations

```graphql
# No arguments = sync all eligible projects. projectId = one project.
# piPeriodId = only the projects of that PI ("Sync all project PI <code>" button).
triggerOperationalStabilitySync(projectId: ID, piPeriodId: ID): OperationalStabilitySyncResult!

# decision: ACCEPT applies pendingValue; KEEP_PREVIOUS keeps value.
resolveOperationalStabilityReview(id: ID!, decision: ReviewDecision!): OperationalStability!
```

`OperationalStabilitySyncResult` has `results: [{ projectId, syncStatus, errorMessage }]`, one entry per project, so the UI can report "X synced, Y failed". The frontend reloads the table afterwards.

## Behaviour the frontend relies on

1. One row per project. A re-sync updates the existing row and never creates a second one.
2. A failed project keeps its previous `value` and `lastSyncedAt`; only its `syncStatus`, `lastAttemptAt` and `errorMessage` change. Other projects are not affected.
3. If a re-sync returns a different value and `usedInFinalizedScore` is true, the stored `value` is not changed. The new number goes to `pendingValue` and `reviewStatus` becomes `NEEDS_REVIEW`.
4. Manual sync is limited to Admin and Delivery Coach roles.

## Open questions

1. **Source:** which SLA monitoring tool and API do we sync from, and what identifies a project there?
2. **Schedule:** where is the sync interval configured, and what is the default?
3. **Eligible projects:** which projects are synced (active only, projects in the current PI, projects with a mapping)?
4. **Per PI or per project:** is the metric stored per project and PI, or per project only? The tab has a "Filter by PI" and a "Sync all project PI <current PI>" button.
5. **Review ownership:** who is allowed to resolve a flagged change?

Thanks!
