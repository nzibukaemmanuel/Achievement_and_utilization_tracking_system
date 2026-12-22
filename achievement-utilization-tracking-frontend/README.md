# AUTS — Achievement Utilization Tracking System (Frontend)

Angular frontend for tracking project performance (Program Increments), utilization periods, bonus
calculation, resources and stakeholder feedback at Amali Tech.

Built with **Angular 21** (standalone components, `@ngrx/signals`). It talks to the backend only
over **GraphQL** through `apollo-angular`, signs users in through the Amalitech SSO, and is styled
with **Tailwind CSS v4**.

> Full documentation is in [`docs/`](docs/README.md).

---

## Table of Contents

1. [Quick Start](#quick-start)
2. [Tech Stack](#tech-stack)
3. [Project Structure](#project-structure)
4. [Path Aliases](#path-aliases)
5. [Scripts](#scripts)
6. [Configuration](#configuration)
7. [Development Workflow](#development-workflow)
8. [Documentation Index](#documentation-index)

---

## Quick Start

**Prerequisites:** Node.js 24 (see `.nvmrc`), Yarn 4 through Corepack (`corepack enable`; the version
is pinned in `package.json`), and an `NPM_TOKEN` so Yarn can install the private `@amalitechnpm`
packages.

```bash
git clone https://github.com/Amali-Tech/achievement-utilization-tracking-frontend.git
cd achievement-utilization-tracking-frontend
yarn install
yarn start          # http://localhost:4200
```

By default the app calls the shared **test** backend and the Amalitech dev SSO, so no local backend
is needed. To use a backend on your machine, see the
[development guide](docs/development-guide.md#3-choosing-a-backend).

---

## Tech Stack

| Layer | Technology | Notes |
|---|---|---|
| Framework | Angular 21 | Standalone components only, no NgModules |
| State | `@ngrx/signals` (`signalStore`) | No classic NgRx (no actions, reducers or effects) |
| Data | `apollo-angular` 13 + `@apollo/client` 4 | All feature data goes through GraphQL; `HttpClient` is used only for the SSO calls |
| Auth | Amalitech SSO, cookies (`js-cookie`, `jwt-decode`) | See [auth and access control](docs/auth-and-access-control.md) |
| Styling | Tailwind CSS v4 | CSS-first config via `@theme` in `src/styles.css`; no `tailwind.config` |
| Tests | Vitest 4 | Via `@angular/build:unit-test`, not Karma or Jasmine |
| Package manager | Yarn 4 (Berry) | Pinned via `packageManager` in `package.json` |
| Lint and format | ESLint 8 (`.eslintrc.json`) + Prettier 3 | |
| Design system | `@amalitechnpm/at-design-system` | CSS copied into `public/build/` on `postinstall` and `prebuild` |
| CI and deploy | Jenkins, Docker (nginx), Helm on EKS | See [arms-eks.md](docs/arms-eks.md) |

Read [`PROJECT-RULES.md`](PROJECT-RULES.md) before adding code: it holds the mandatory conventions.

---

## Project Structure

```txt
├── public/                 Static assets: icons/, illustrations, logos (build/ is generated)
├── src/
│   ├── app/
│   │   ├── config/
│   │   │   ├── bootstrap/        app.config.ts: providers and startup initializer
│   │   │   └── graphql-provider/ apollo.client.ts: Apollo links and error handling
│   │   ├── routes/         Root route table (app.routes.ts) + one <feature>.routes.ts per area
│   │   ├── store/          One @ngrx/signals signalStore per domain (flat)
│   │   ├── core/           App-wide infrastructure:
│   │   │   ├── data/           Static and derived config per domain (*.data.ts)
│   │   │   ├── directives/     Custom directives (has-role, numeric-only, alphanumeric, ...)
│   │   │   ├── enums/          Domain enums (canonical; core/enum/ is a legacy folder)
│   │   │   ├── error-handler/  AppErrorHandler (not registered; see known issues)
│   │   │   ├── guards/         authGuard, roleGuard
│   │   │   ├── interceptors/   authInterceptor
│   │   │   ├── services/       One subfolder per domain
│   │   │   └── types/          Domain types and interfaces (*.types.ts)
│   │   ├── shared/         Reusable UI: ui-kit/, components/, layouts/
│   │   └── pages/          Route-level feature areas (auth, bonus-calculator, bonus-period,
│   │                       configurations, dashboard, my-surveys, pi, projects, resources, welcome)
│   ├── graphql/            queries/ and mutations/, one file per domain
│   ├── helpers/            Pure utilities and validators
│   └── environments/       environment.ts (committed fallback; CI overwrites it from Vault)
├── scripts/                CI helper scripts (branch name and package validators)
├── achievement-utilization-tracking-frontend/   Helm chart (Chart.yaml, templates, values-*.yaml)
├── docs/                   Documentation
├── Dockerfile, nginx.conf  Image served by nginx on port 8080
├── Jenkinsfile             CI/CD pipeline
├── PROJECT-RULES.md        Mandatory coding rules
├── angular.json            Angular workspace config (build, test, lint)
└── package.json
```

There is no `features/` folder (the grouping folder is `pages/`) and no end-to-end test folder: all
tests are unit and component tests with Vitest.

---

## Path Aliases

Declared in `tsconfig.json`. Import through these instead of deep relative paths.

```txt
@core/*         -> src/app/core/*
@shared/*       -> src/app/shared/*
@store/*        -> src/app/store/*
@routes/*       -> src/app/routes/*
@pages/*        -> src/app/pages/*
@config/*       -> src/app/config/*
@graphql/*      -> src/graphql/*
@helpers/*      -> src/helpers/*
@environments/* -> src/environments/*
```

---

## Scripts

```bash
yarn start          # ng serve
yarn build          # production build into dist/
yarn lint           # ng lint
yarn lint:fix
yarn format         # prettier src/ --write
yarn tsc --noEmit   # type check only
yarn test           # unit tests once, with coverage
yarn test:watch
yarn verify         # format, lint:fix, lint, tsc --noEmit, tests with coverage
```

Run `yarn verify` before considering a change complete. On Windows, run tests from PowerShell or CMD,
not Git Bash (see [testing.md](docs/testing.md)).

---

## Configuration

Configuration is baked in at build time. There is no runtime config file.

`src/environments/environment.ts` holds three values:

| Property | Meaning |
|---|---|
| `ssoBaseUrl` | Amalitech SSO base URL |
| `graphqlUrl` | Backend GraphQL endpoint (committed value: the shared test backend) |
| `stabilityDashboardUrl` | Grafana Operational Stability dashboard |

The file is committed so `ng test`, `ng lint` and `ng serve` always resolve it. In CI it is
overwritten from Vault (`secret/<env>/arms-microfrontend/achievement-utilization-tracking-frontend`),
one property per key, so the key names are the property names. The `production` build configuration
deliberately has no `fileReplacements` entry: adding one would discard the Vault-written file. See
[arms-eks.md](docs/arms-eks.md).

If you point `graphqlUrl` at a local backend, do not commit that change.

---

## Development Workflow

- **Branches:** `<type>/<short-description>` from `develop`, with types `feat`, `fix`, `refactor`,
  `chore`, `docs`, `test` (also `hotfix`, `release`, `build`, `ci`).
- **Commits and PR titles:** Conventional Commits, `type(scope): description`.
- **Pull requests:** target `develop` and fill in the PR template. Run `yarn verify` first and try
  the change in the browser.

Details, the PR template and troubleshooting are in the
[development guide](docs/development-guide.md). Commit-check setup is in
[pre-commit-setup.md](docs/pre-commit-setup.md).

---

## Documentation Index

| Document | Description |
|---|---|
| [`docs/README.md`](docs/README.md) | Index and map of all documentation |
| [`docs/development-guide.md`](docs/development-guide.md) | Setup, backend choice, git workflow, PR template, troubleshooting |
| [`docs/architecture.md`](docs/architecture.md) | Stack, layout, bootstrap, state, data flow, error handling, styling |
| [`docs/auth-and-access-control.md`](docs/auth-and-access-control.md) | SSO sign-in, cookies, guards, roles, access matrix |
| [`docs/features.md`](docs/features.md) | What each screen does and the business rules |
| [`docs/routes.md`](docs/routes.md) | Every route with its guard and component |
| [`docs/state-and-data.md`](docs/state-and-data.md) | Stores, services and GraphQL operations |
| [`docs/ui-components.md`](docs/ui-components.md) | Shared components, directives, helpers, icons, Tailwind tokens |
| [`docs/testing.md`](docs/testing.md) | Vitest conventions, mocking, coverage |
| [`docs/arms-eks.md`](docs/arms-eks.md) | Pipeline, Vault configuration, image and Helm chart |
| [`docs/pre-commit-setup.md`](docs/pre-commit-setup.md) | Git hooks and how they relate to CI |
| [`docs/known-issues.md`](docs/known-issues.md) | Known gaps and loose ends |
| [`PROJECT-RULES.md`](PROJECT-RULES.md) | Mandatory coding rules |
