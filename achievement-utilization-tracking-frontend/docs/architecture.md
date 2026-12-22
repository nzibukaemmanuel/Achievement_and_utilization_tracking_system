# Architecture

How the AUTS frontend is put together. For what each screen does see [features.md](features.md);
for the mandatory coding rules see [`PROJECT-RULES.md`](../PROJECT-RULES.md).

## 1. What the app is

A single-page Angular application for Amali Tech staff. It supports:

- **Program Increments (PIs):** time-boxed periods where projects are scored against weighted
  metrics.
- **Utilization periods** (called *bonus periods* in the code): quarters for which the utilization
  bonus is calculated, capped and approved.
- **Bonus calculation:** monthly scores, earned bonuses, cap overrides, staffing and finance
  approval, exports.
- **Resources:** projects, employees, Clock-IT time data, Sonar projects, ARM services, stakeholders.
- **Dashboard, configuration, audit log** and **stakeholder surveys**.

The frontend talks to the backend only through GraphQL. Sign-in is delegated to the Amalitech SSO.

## 2. Tech stack

| Layer | Technology | Notes |
|---|---|---|
| Framework | Angular 21 | Standalone components only, no NgModules. OnPush everywhere. |
| State | `@ngrx/signals` (`signalStore`) | No classic NgRx (no actions, reducers or effects). |
| Data | `apollo-angular` 13 with `@apollo/client` 4 | All feature data goes through Apollo. The SSO calls use `HttpClient`. |
| Styling | Tailwind CSS 4 | CSS-first config (`@theme` in `src/styles.css`), no `tailwind.config`. |
| Design system | `@amalitechnpm/at-design-system` | CSS copied into `public/build/` by the `copy-styles` script. |
| Charts | `chart.js` with `ng2-charts` | Dashboard charts. |
| Export | `exceljs`, `xlsx`, `jspdf` with `jspdf-autotable`, `file-saver` | Excel, PDF and CSV exports and upload parsing. |
| Auth helpers | `js-cookie`, `jwt-decode` | Token cookies and expiry. |
| Tests | Vitest 4 with jsdom | Through the Angular `@angular/build:unit-test` builder. |
| Language | TypeScript 5.9, strict | `strictTemplates`, no unused locals or parameters. |
| Tooling | Yarn 4 (Berry), Node 24, ESLint 8, Prettier 3 | `packageManager` and `engines` are pinned in `package.json`. |

## 3. Folder layout

```txt
├── public/                  Static assets: icons/, illustrations, logos (build/ is generated)
├── src/
│   ├── app/
│   │   ├── config/
│   │   │   ├── bootstrap/        app.config.ts (providers, startup initializer)
│   │   │   └── graphql-provider/ apollo.client.ts (links, error handling)
│   │   ├── routes/           app.routes.ts and one <feature>.routes.ts per area
│   │   ├── store/            One signalStore per domain (flat)
│   │   ├── core/
│   │   │   ├── data/             Static and derived configuration (*.data.ts)
│   │   │   ├── directives/       Custom directives
│   │   │   ├── enums/            Domain enums (canonical place for new enums)
│   │   │   ├── enum/             Legacy folder, holds only project-type.enum.ts
│   │   │   ├── error-handler/    AppErrorHandler (not registered, see known-issues)
│   │   │   ├── guards/           authGuard, roleGuard
│   │   │   ├── interceptors/     authInterceptor
│   │   │   ├── services/         One folder per domain
│   │   │   └── types/            Domain types and interfaces (*.types.ts)
│   │   ├── shared/
│   │   │   ├── ui-kit/           Generic primitives (button, table, modal, ...)
│   │   │   ├── components/       Composite widgets (search-bar, add-modal, ...)
│   │   │   └── layouts/          The authenticated app shell
│   │   └── pages/            Route-level feature areas
│   ├── graphql/
│   │   ├── queries/          One *.queries.ts per domain
│   │   └── mutations/        One *.mutations.ts per domain
│   ├── helpers/              Pure utilities and validators
│   └── environments/         environment.ts (committed fallback, CI overwrites it)
├── scripts/                  CI helper scripts
├── achievement-utilization-tracking-frontend/   Helm chart (see arms-eks.md)
└── docs/                     This documentation
```

There is no `features/` folder (the grouping folder is `pages/`) and no `e2e/` folder.

### Path aliases

Declared in `tsconfig.json`. Import through these instead of long relative paths.

| Alias | Maps to |
|---|---|
| `@core/*` | `src/app/core/*` |
| `@shared/*` | `src/app/shared/*` |
| `@store/*` | `src/app/store/*` |
| `@routes/*` | `src/app/routes/*` |
| `@pages/*` | `src/app/pages/*` |
| `@config/*` | `src/app/config/*` |
| `@graphql/*` | `src/graphql/*` |
| `@helpers/*` | `src/helpers/*` |
| `@environments/*` | `src/environments/*` |

`@helpers` points to `src/helpers`, not `src/app/helpers`.

## 4. Startup

`src/main.ts` calls `bootstrapApplication(App, appConfig)`. The providers live in
`src/app/config/bootstrap/app.config.ts`:

| Provider | Purpose |
|---|---|
| `provideBrowserGlobalErrorListeners()` | Browser-level error listeners |
| `provideRouter(routes, withViewTransitions())` | Router with view transitions |
| `provideHttpClient(withFetch(), withInterceptors([authInterceptor]))` | `HttpClient` for the SSO calls |
| `provideApollo(apolloClient)` | The Apollo client (section 6) |
| `provideAppInitializer` | Runs `AuthService.initializeAuth()`, then `UserService.initialize()` only if the user is authenticated. Any failure sends the user to `/error`. |

The initializer only loads the user when authenticated, because loading it without a token would
cause a 401, a failed refresh and a logout loop.

No zone-related provider is configured. Change detection relies on signals and `OnPush`.

### Root component

`src/app/app.ts` (`auts-root`):

- Injects `ThemeService` so the `.dark` class is on `<html>` before any route renders.
- Shows a full-screen "Desktop required" message below the `md` breakpoint (768px). Above it, the
  router outlet is rendered.

### The app shell

Authenticated routes render inside `AppShellComponent`
(`src/app/shared/layouts/app-shell`): a skip link, the toast host, a route progress bar, the
sidebar, the navbar and `<main id="main-content">` with the router outlet. `my-surveys` and
`welcome` are outside the shell.

## 5. State management

State is kept in three places, each with one job.

| Where | What it holds | Lifetime |
|---|---|---|
| **Services** (`core/services`) | Server data as signals, loading flags, the calls to the backend | Usually app-wide (`providedIn: 'root'`) |
| **Stores** (`store`) | Screen state: search text, filters, current page, open menus and modals, pending confirmations. Derived values such as filtered and paged lists. | One instance per page, through `providers: [XStore]` on the page component |
| **URL** | A few shareable filters | See [features.md](features.md): bonus calculator and scoring-framework list |

Rules of thumb:

- A store never calls Apollo itself (one exception exists, see [state-and-data.md](state-and-data.md)).
  It injects a service.
- Services own *data*; stores own *what the user is doing with it*.
- Success toasts are raised by stores. Error toasts come from the Apollo error link (section 7).

The full inventory, with the store pattern and an example, is in [state-and-data.md](state-and-data.md).

## 6. Data flow and Apollo

```
Component ──> Store ──> Service ──> Apollo ──> authLink ──> errorLink ──> HttpLink ──> Backend /graphql
   ▲            │          │
   └─ signals ──┴─ signals ┘
```

`src/app/config/graphql-provider/apollo.client.ts`:

- Link chain: `authLink`, then `errorLink`, then `HttpLink` (`withCredentials: true`).
- `authLink` adds `Authorization: Bearer <token>` when a valid token exists.
- Cache is a plain `InMemoryCache()` with no type policies.
- No global default fetch policy. Services set `fetchPolicy` on each call and use `'network-only'`
  almost everywhere, so lists are always fresh.
- The GraphQL URL is `environment.graphqlUrl`.

GraphQL documents live in `src/graphql`, are typed with `gql<Response, Vars>`, and are called from
services with `firstValueFrom(apollo.query(...))`. See [state-and-data.md](state-and-data.md).

## 7. Error handling

Errors are handled in one place, the Apollo `ErrorLink`, which raises toasts through `ToastService`.

| Error classification | What the user sees |
|---|---|
| `UNAUTHORIZED` | Toast "Session expired. Please log in again." |
| `FORBIDDEN` | Toast "You do not have permission to perform this action." Then the user is reloaded and, if the current route no longer allows their role, sent to `/dashboard`. |
| `NOT_FOUND` | Toast with the message (unless silenced, or the message is a "no active period" case) |
| `BAD_REQUEST` | Toast with the error list or message. Skipped for the `DUPLICATE_FILE_UPLOAD` code. |
| Anything else | Toast with the message, or "An unexpected error occurred." |
| Protocol error | Toast "Protocol error: ..." |
| Network error | Toast "Network error: ..." |

A caller can silence a toast by setting a flag in the operation `context`: `silentForbidden`,
`silentNotFound`, `silentBadRequest` or `silentNetworkError`. These are used where a page handles
the failure itself, for example in the bonus period, PI, project and scoring-framework services.

Other failure surfaces:

- A failure during startup goes to `/error` (`AuthErrorPageComponent`).
- An unknown URL shows `NotFoundPageComponent`.
- `AppErrorHandler` (a global Angular `ErrorHandler`) exists but is **not registered**, so uncaught
  exceptions are not turned into toasts. See [known-issues.md](known-issues.md).

Toasts auto-dismiss after 4 seconds (8 seconds for errors).

## 8. Configuration

Configuration is baked in at build time. There is no runtime config file.

`src/environments/environment.ts` is committed as a typed fallback so `ng test`, `ng lint` and
`ng serve` always resolve `@environments/environment`:

| Property | Meaning |
|---|---|
| `ssoBaseUrl` | Amalitech SSO base URL (`/v2/login`, `/login-token`, `/refresh-token`, `/logout`) |
| `graphqlUrl` | The backend GraphQL endpoint |
| `stabilityDashboardUrl` | Grafana Operational Stability dashboard, used when the backend sends no dashboard link |

In CI the file is overwritten from Vault before the build, one property per Vault key, so the Vault
key names are the property names (see [arms-eks.md](arms-eks.md)). The `production` build
configuration deliberately has no `fileReplacements`, because that would discard the Vault values.

The committed `graphqlUrl` points at the shared **test** backend. To use a backend on your machine
see [development-guide.md](development-guide.md); never commit that local change.

`proxy.config.json` proxies `/graphql` to the test backend for `ng serve`. It only matters if
`graphqlUrl` is changed to the relative path `/graphql`, because the default value is absolute.

## 9. Styling and theming

- Tailwind 4 through PostCSS (`.postcssrc.json`). Tokens are declared in the `@theme` block of
  `src/styles.css`. There are no component CSS files.
- Brand colour families: `brandBase`, `brandDarkBlue`, `brandError`, `brandGray`, `brandLavender`,
  `brandOrange`, `brandSuccess`, `brandWarning`, plus `lightBlue`, `indigo`, `pink`, `purple`,
  `teal`, `ultramarine`. Fonts: `font-poppins` for headings, `font-inter` for body text.
- Dark mode: a `.dark` class on `<html>` remaps the colour variables. `ThemeService` stores the
  preference (`light`, `dark` or `system`) and toggles the class.
- Details and the component catalogue are in [ui-components.md](ui-components.md).

## 10. Build, quality and delivery

| Concern | Where |
|---|---|
| Build targets, budgets, test and lint config | `angular.json` (project `achievement-tracker`, selector prefix `auts`) |
| Production budgets | Initial bundle warning at 500 kB, error at 1 MB |
| CI pipeline, Docker image, Helm chart | [arms-eks.md](arms-eks.md) |
| Local commit checks | [pre-commit-setup.md](pre-commit-setup.md) |
| SonarQube | `sonar-project.properties` (coverage from `coverage/achievement-tracker/lcov.info`) |
