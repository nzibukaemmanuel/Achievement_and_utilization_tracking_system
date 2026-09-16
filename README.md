# AUTS — Achievement Utilization Tracking System (Frontend)

Angular frontend for tracking employee achievements, utilization rates, and bonus/performance metrics across projects and teams at Amali Tech.

Built with **Angular** (standalone components, `@ngrx/signals`), talks to the backend exclusively over **GraphQL** via `apollo-angular`, and is styled with **Tailwind CSS v4**. This project was originally generated using [Angular CLI](https://github.com/angular/angular-cli) version 21.2.6.

---

## Table of Contents

1. [Quick Start](#quick-start)
2. [Tech Stack](#tech-stack)
3. [Project Structure](#project-structure)
4. [Path Aliases](#path-aliases)
5. [Development Workflow](#development-workflow)
6. [Running Tests & Quality Checks](#running-tests--quality-checks)
7. [Runtime Configuration](#runtime-configuration)
8. [Building](#building)
9. [Code Scaffolding](#code-scaffolding)
10. [Documentation Index](#documentation-index)

---

## Quick Start

**Prerequisites:** Node.js, Yarn 4 (managed via Corepack — `packageManager` is pinned in `package.json`), and a running instance of the [backend](https://github.com/Amali-Tech/achievement-utilization-tracking-backend) (GraphQL API on `localhost:8080` by default).

```bash
# 1. Clone the repository
git clone https://github.com/Amali-Tech/achievement-utilization-tracking-frontend.git
cd achievement-utilization-tracking-frontend

# 2. Install dependencies
yarn install

# 3. Start the dev server
yarn start

# 4. Open the app
open http://localhost:4200/
```

The app auto-reloads on source changes. GraphQL requests go to `http://localhost:8080/graphql` locally (see [Runtime Configuration](#runtime-configuration)).

---

## Tech Stack

| Layer | Technology | Notes |
|---|---|---|
| Framework | Angular 21 | Standalone components only — no NgModules anywhere in `src/app` |
| State | `@ngrx/signals` (`signalStore`) | No classic NgRx (no actions/reducers/effects/selectors) |
| Data layer | `apollo-angular` (GraphQL) | All server communication — no REST `HttpClient` calls in feature code |
| Styling | Tailwind CSS v4 | CSS-first config via `@theme` in `src/styles.css`, no `tailwind.config.js/ts` |
| Test runner | Vitest | Via `@angular/build:unit-test`, not Karma/Jasmine |
| Package manager | Yarn 4 (Berry) | Pinned via `packageManager` in `package.json` |
| Linting/formatting | ESLint (`ng lint`) + Prettier | Config in `.eslintrc.json` / `.prettierrc` |
| Design system | `@amalitechnpm/at-design-system` | CSS copied into `public/` on `postinstall`/`prebuild` |

See  `PROJECT-RULES.md` at the repo root for the full architecture reference and mandatory conventions — read both before adding new code.

---

## Project Structure

```txt
├── public/                 Static assets: icons/, illustrations, logos, favicon
├── src/
│   ├── app/
│   │   ├── config/         ApplicationConfig (app.config.ts) + Apollo client factory
│   │   ├── routes/         Root route table (app.routes.ts) + one <feature>.routes.ts per feature
│   │   ├── store/          One @ngrx/signals signalStore per domain (flat, e.g. pi.store.ts)
│   │   ├── core/           App-wide infrastructure:
│   │   │   ├── data/           Static/derived config per domain (*.data.ts)
│   │   │   ├── directives/     All custom directives (has-role, numeric-only, alphanumeric)
│   │   │   ├── enums/          Domain enums (canonical — new enums go here)
│   │   │   ├── enum/           Legacy singular folder (1 file only — do not add to it)
│   │   │   ├── error-handler/  Global ErrorHandler implementation
│   │   │   ├── guards/         Functional route guards (auth, role)
│   │   │   ├── interceptors/   HTTP interceptors (auth token attachment)
│   │   │   ├── services/       One subfolder per domain, @Injectable({ providedIn: 'root' })
│   │   │   └── types/          All domain types/interfaces (*.types.ts)
│   │   ├── shared/         Reusable UI:
│   │   │   ├── ui-kit/         Generic design-system primitives (button, modal, table, ...)
│   │   │   ├── components/     Composite domain-flavored widgets (search-bar, breadcrumb, ...)
│   │   │   └── layouts/        The authenticated app-shell layout
│   │   └── pages/          Route-level feature areas (auth, bonus-calculator, configurations,
│   │                       dashboard, pi, projects, resources, ...)
│   ├── graphql/
│   │   ├── queries/        One *.queries.ts per domain, gql`` tagged
│   │   └── mutations/      One *.mutations.ts per domain
│   ├── helpers/            Shared utils/validators (date, math, pagination, string, permissions)
│   └── environments/       environment.ts (committed fallback; CI writes it from Vault)
├── CLAUDE.md                Full descriptive architecture reference
├── PROJECT-RULES.md         Short, prescriptive rule set
├── angular.json              Angular CLI workspace config (build/test/lint targets)
├── proxy.config.json         Local dev proxy — forwards /graphql to the backend
└── package.json
```

There is no `features/` directory — the route-grouping folder is `pages/`. There is no `e2e/` folder — all testing is unit/component-level via Vitest.

---

## Path Aliases

Defined in `tsconfig.json` / `tsconfig.app.json` — always import via these instead of deep relative paths (`../../../../shared/...`):

```txt
@core/*         -> src/app/core/*
@shared/*       -> src/app/shared/*
@store/*        -> src/app/store/*
@routes/*       -> src/app/routes/*
@pages/*        -> src/app/pages/*
@graphql/*      -> src/graphql/*
@helpers/*      -> src/helpers/*
@config/*       -> src/app/config/*
@environments/* -> src/environments/*
```

There are no per-feature aliases (no `@pi`, `@dashboard`, etc.) — every page is imported through the single broad `@pages/*` alias.

---

## Development Workflow

### 1. Branch naming

```
<type>/<short-description>
```

| Type | When to use |
|---|---|
| `feat` | New feature or capability |
| `fix` | Bug fix |
| `refactor` | Restructuring without behaviour change |
| `chore` | Dependencies, tooling, maintenance |
| `docs` | Documentation only |
| `test` | Test-only changes |

```bash
# Examples (from this repo's history)
git checkout -b feat/finance-audit-log-ui
git checkout -b fix/allow-export-for-closed-period
git checkout -b refactor/audit-log
```

### 2. Commit messages (Conventional Commits)

```
<type>(<scope>): <short description>
```

```bash
git commit -m "fix(bonus-calculator): reload all dependent data on compute"
git commit -m "refactor(audit-log): prefix private fields with underscore"
git commit -m "feat(dashboard): add PI vs BP role-aware export wording"
```

PR and commit titles must follow this same `type(scope): description` convention — see `PROJECT-RULES.md`.

### 3. Pull request checklist

Before opening a PR, make sure:

- [ ] Branch name follows the convention
- [ ] All commits follow Conventional Commits
- [ ] PR title follows Conventional Commits (`type(scope): description`)
- [ ] `yarn verify` passes locally
- [ ] UI changes have been exercised in the browser (golden path + edge cases)

---

## Running Tests & Quality Checks

```bash
yarn lint          # ng lint
yarn lint:fix      # ng lint --fix=true
yarn format        # prettier src/ --write
yarn test          # ng test (Vitest)
yarn test:watch    # ng test --watch
yarn tsc --noEmit  # type-check only

# Full verify — run this before considering any change complete
yarn verify        # format -> lint:fix -> lint -> tsc --noEmit -> ng test --watch=false --coverage
```

Every component/service/guard/directive/store has a colocated `*.spec.ts`. A component spec must at minimum cover creation, input rendering (if inputs exist), and output/event emission (if outputs exist).

---

## Runtime Configuration

Environment-specific settings are loaded at runtime from `public/config.json` (gitignored — never committed):

- `ssoBaseUrl`: Base URL for Amalitech SSO (used for `/v2/login`, `/login-token`, `/logout`).

For staging/production, deploy the same frontend build but replace `public/config.json` with the correct values for that environment.

`src/environments/environment.ts` holds the GraphQL endpoint and the SSO base URL. It is
committed with the testing values so `ng test`, `ng lint` and `ng serve` always resolve
`@environments/environment`, and in CI it is overwritten from Vault
(`secret/<env>/arms-microfrontend/achievement-utilization-tracking-frontend`) before the build —
one property per Vault key, so the key names are the property names. See
[`docs/arms-eks.md`](docs/arms-eks.md).

The `production` build configuration deliberately has no `fileReplacements` entry: adding one
would discard the Vault-written file.

Locally, `proxy.config.json` forwards `/graphql` requests to `https://auts-backend.amalitech-dev.net` when running `ng serve` against a remote backend instead of localhost.

---

## Building

```bash
yarn build
```

Compiles the project and stores build artifacts in `dist/`. The production build optimizes for performance and speed. `postinstall`/`prebuild` hooks copy the design system's CSS into `public/` automatically.

---

## Code Scaffolding

```bash
ng generate component component-name
ng generate --help   # full list of available schematics
```

Before generating anything new, check `PROJECT-RULES.md` §17/§20 — most UI needs already have a shared component to extend rather than a new one to create.

---

## Documentation Index

| Document | Location | Description |
|---|---|---|
| Architecture reference | [`CLAUDE.md`](CLAUDE.md) | Full descriptive + mandatory-rules reference for the codebase |
| Prescriptive rule set | [`PROJECT-RULES.md`](PROJECT-RULES.md) | Shorter, enforced rules (extraction, styling, naming, reusability) |
| Angular CLI reference | [angular.dev/tools/cli](https://angular.dev/tools/cli) | Detailed Angular CLI command reference |
