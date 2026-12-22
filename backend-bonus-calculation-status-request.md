

The frontend now warns users when the latest bonus calculation did not give current results. The backend does not expose any calculation status yet: `BonusStatus` is the bonus period's lifecycle, and the only timestamp is `computedAt` on individual scores. Below are the story, what the frontend expects, and the open questions.

## User story

> As a Staffing Team member or Finance user, I want to see when the latest bonus calculation failed or brought no new update from Clock-IT, so that I understand why no scores are shown and do not assume they are current.

Acceptance criteria (frontend, already built and waiting for this field):

- When the latest calculation status is not `SUCCESS`, or is `SUCCESS` but with no new update from Clock-IT, the Bonus Scores page shows a red banner saying the latest attempt did not complete, or completed but Clock-IT had no new update, so no current bonus scores are available. The backend clears the scores in these cases instead of keeping outdated ones, so the page is empty and explains why.
- The payroll download (`utilizationBonusExport`) carries a warning that the results may be outdated.
- When the status is `SUCCESS` with an update, nothing changes.

## What the frontend expects

### Enum

```graphql
enum BonusCalculationRunStatus { SUCCESS FAILED RUNNING }
```

### Type

```graphql
type BonusCalculationStatus {
  bonusPeriodId: ID!
  status: BonusCalculationRunStatus!
  noNewUpdate: Boolean!        # true when the attempt finished but Clock-IT had nothing new
  lastAttemptAt: String        # last attempt, successful or not
  errorMessage: String         # set when status is FAILED
}
```

### Query

```graphql
type Query {
  bonusCalculationStatus(bonusPeriodId: ID!): BonusCalculationStatus!
}
```


