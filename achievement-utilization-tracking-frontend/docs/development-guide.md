# Development Guide

Everything needed to run the frontend, make a change and get it merged.

## 1. Prerequisites

| Tool | Version | Notes |
|---|---|---|
| Node.js | 24 | `.nvmrc` says `24`; `package.json` requires `^24.0.0` |
| Yarn | 4.14.1 (Berry) | Pinned in `package.json`; enable with `corepack enable` |
| Git | any recent | |
| `NPM_TOKEN` | | Needed to install the private `@amalitechnpm` packages. `.yarnrc.yml` reads it as `${NPM_TOKEN:-}`. |

You also need a backend to talk to. By default the app calls the shared **test** backend, so you do
not have to run one.

## 2. Install and run

```bash
git clone https://github.com/Amali-Tech/achievement-utilization-tracking-frontend.git
cd achievement-utilization-tracking-frontend
yarn install        # also copies the design system CSS into public/build (postinstall)
yarn start          # http://localhost:4200
```

The dev server reloads on every change.

## 3. Choosing a backend

`src/environments/environment.ts` decides where the app calls. The committed values point at the
shared test environment:

| Property | Committed value |
|---|---|
| `ssoBaseUrl` | `https://amalitech-sso.amalitech-dev.net` |
| `graphqlUrl` | `https://arms-auts-test.amalitech-dev.net/graphql` |

### Using a backend on your machine

1. Run the backend (its repository has its own instructions). Deployed profiles use port 8080; your
   local setup may use another, so use whatever port yours listens on.
2. Allow the dev server's origin in the **backend's** `ALLOWED_ORIGINS` setting, for example
   `http://localhost:4200,http://127.0.0.1:4200`. Without it the browser blocks the requests.
3. Change `graphqlUrl` in your **local** `src/environments/environment.ts` to
   `http://localhost:<port>/graphql`.
4. **Do not commit that change.** Revert it (`git checkout src/environments/environment.ts`) or leave
   it unstaged. In CI the file is overwritten from Vault anyway.

Sign-in still goes to the remote dev SSO even with a local backend. Your role comes from the backend,
so with a fresh local database you may need your user's role set there before most pages open (see the
backend repository).

`proxy.config.json` can proxy `/graphql` to the test backend, but it only helps if `graphqlUrl` is
the relative path `/graphql`; the default value is absolute.

## 4. Scripts

| Command | What it does |
|---|---|
| `yarn start` | `ng serve` (development configuration) |
| `yarn build` | Production build into `dist/` (`prebuild` copies the design system CSS) |
| `yarn watch` | Development build in watch mode |
| `yarn lint` / `yarn lint:fix` | ESLint on `src/**/*.ts` and `src/**/*.html` |
| `yarn format` | `prettier src/ --write` |
| `yarn tsc --noEmit` | Type check only |
| `yarn test` | Unit tests once, with coverage |
| `yarn test:watch` | Unit tests in watch mode |
| `yarn verify` | `format`, `lint:fix`, `lint`, `tsc --noEmit`, tests with coverage |
| `yarn copy-styles` | Copies the design system CSS into `public/build/` |

> `yarn` 4 does not accept `-s`; call `yarn <script>` or `yarn ng ...` directly.

## 5. Git workflow

### Branches

`develop` is the integration branch. Create `<type>/<short-description>` from it and open a pull
request back into `develop`. `testing`, `staging` and `production` are deploy branches reached by
promotion pull requests (see [arms-eks.md](arms-eks.md)).

| Type | Use for |
|---|---|
| `feat` | New functionality |
| `fix` | Bug fix |
| `refactor` | Restructuring without behaviour change |
| `chore` | Dependencies, tooling |
| `docs` | Documentation only |
| `test` | Tests only |

`hotfix`, `release`, `build` and `ci` are also accepted.

### Commits

Conventional Commits: `type(scope): description`, with a lowercase scope (letters, digits, hyphens)
and a description of at most 150 characters.

```bash
git commit -m "fix(bonus-calculator): reload all dependent data on compute"
git commit -m "feat(dashboard): add PI vs BP role-aware export wording"
```

### Pull requests

- The title follows the same `type(scope): description` form.
- Fill in the repository PR template:

  | Section | What to write |
  |---|---|
  | Summary | What the PR does and why |
  | Related Issue | The ticket, `Closes #...` |
  | Changes Made | The key changes as a list |
  | Type of Change | Feature, bug fix, refactoring, performance, UI/UX, documentation, tests, breaking change |
  | Implementation Details | The technical approach and important decisions |
  | Screenshots / Recordings | Required for UI changes |
  | Testing | Unit, integration, manual, existing tests pass, no new lint errors, build succeeds; plus the results |
  | Checklist | Coding standards, self review, tests, docs, breaking changes, no debug code, no new warnings, correct target branch |
  | Deployment Considerations | Environment, configuration or migration steps |
  | Additional Notes | Limitations and follow-ups |

- Tick only the boxes that are true. Leave a box unticked (and say so) if you did not do it.

### Before you open the PR

```bash
yarn verify
```

and exercise the change in the browser (the happy path and the edge cases). CI then runs lint,
tests, and SonarQube on the PR (see [pre-commit-setup.md](pre-commit-setup.md) and
[arms-eks.md](arms-eks.md)).

## 6. Where does my code go?

| I am adding... | It goes in |
|---|---|
| A page | `src/app/pages/<feature>/`, registered in `src/app/routes/<feature>.routes.ts` with a `roleGuard` |
| A reusable UI piece | `src/app/shared/ui-kit` (generic) or `src/app/shared/components` (domain-flavoured) |
| Screen state | A store in `src/app/store`, provided by the page |
| Server calls | A service in `src/app/core/services/<domain>` and a document in `src/graphql` |
| Types | `src/app/core/types/<domain>.types.ts` |
| Static data, options, labels | `src/app/core/data/<domain>.data.ts` |
| An enum | `src/app/core/enums/` (not the legacy `core/enum/`) |
| A pure helper or validator | `src/helpers/` |
| An icon | `public/icons/` plus the `IconName` union |

The mandatory rules (no inline SVG, no component CSS, no arbitrary Tailwind values, extraction of
types and data, naming, imports) are in [`PROJECT-RULES.md`](../PROJECT-RULES.md).

## 7. Code conventions

- Standalone components, `OnPush`, `auts-` selector prefix, signals for state.
- Explicit member accessibility: `public`, `protected` for template-only members, `private` with a
  leading underscore (`_apollo`). Constructors have no `public`.
- Use the path aliases (`@core`, `@shared`, ...), never long relative imports.
- ESLint: `no-console` and `no-explicit-any` are errors; floating promises, `??` over `||`,
  `await` in loops and unused variables are warnings.
- Prettier: 100 columns, single quotes, Angular parser for templates.

## 8. Troubleshooting

| Problem | Fix |
|---|---|
| `Vitest failed to find the runner` | You ran tests from Git Bash. Use PowerShell or CMD. |
| Prettier flags files you did not touch (Windows) | Line endings: `core.autocrlf=true` leaves CRLF in your working copy. The committed content is LF. Compare against what is committed. |
| Browser shows CORS errors against a local backend | Add `http://localhost:4200` to the backend `ALLOWED_ORIGINS`. |
| "Session expired" toasts that do not go away | Clear the `app-token`, `login-hint` and `ms-refresh-token` cookies and the `post-logout` entry in local storage, then reload and sign in again. |
| Redirected to `/error` at startup | The startup auth or user load failed. Check the network tab for the SSO calls and the `GetCurrentUser` query. |
| Redirected to `/dashboard`, `/my-surveys` or `/welcome` | Your role is not allowed on that route. See [auth-and-access-control.md](auth-and-access-control.md). |
| Sonar flags a dynamic ARIA attribute (S6807) | A property binding such as `[attr.aria-checked]` can be reported as a missing attribute. Interpolating it (`aria-checked="{{ value }}"`) renders the same attribute and satisfies the rule. |
| TypeScript rejects an icon `name` | The name is not in the `IconName` union. Add the SVG to `public/icons/` and the name to the union (see [ui-components.md](ui-components.md)). |
