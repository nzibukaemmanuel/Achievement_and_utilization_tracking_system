# Staging UAT & Production Sign-off

This document defines what "staging has been validated" means before a `main` build is
allowed to reach production, and how that check is enforced in the pipeline.

---

## Why this exists

`Jenkinsfile`'s `getTargetEnv()` maps `main` straight to `prod` — there is no separate
promotion step between a green build and a production rollout. The automated gates
(Trivy, Gitleaks, lint/tsc, unit test coverage, SonarQube Quality Gate, bundle budget)
catch code-level regressions, but none of them confirm a human actually exercised the
feature on `staging`. The `UAT Sign-off (Production)` stage exists to require that
confirmation explicitly, rather than relying on the SonarQube gate as an implicit stand-in
for release readiness.

## What to check before approving

Before approving the `UAT Sign-off (Production)` input on a `main` build:

1. **The change has been deployed to staging** (`https://auts-frontend-staging.amalitech-dev.net`)
   via a `staging`-branch build, and that build is green.
2. **The golden path works on staging** — sign in through the staging SSO instance and
   exercise the feature(s) the change affects.
3. **No regressions** in adjacent flows that share components/state with the change.
4. **Staging Grafana dashboards** (`frontend-logs.json`, `auts-backend-metrics.json`) show
   no new error spikes since the staging deploy.

## How it's enforced

The `Jenkinsfile` pauses on an `input` step (`UAT Sign-off (Production)`, gated to
`branch 'main'`) immediately before `Docker Build & Push`. Anyone with Jenkins build
permissions can approve it today; the step exists to make the checkpoint explicit and
auditable in the build log, not to restrict *who* can approve. The input is wrapped in a
24-hour timeout so an unanswered approval doesn't hold a Jenkins executor indefinitely —
if it times out, re-run the build once staging has been validated.

## Related docs

- `docs/pre-commit-setup.md` — the automated checks that run before this gate.
- `docs/deploy-remote-detailed.md` — what happens after approval, during `Deploy to EC2`.
