# Authentication and Access Control

How users sign in, how the session is kept alive, and how roles limit what they can reach. The
route-by-route access list is in [routes.md](routes.md).

## 1. Sign-in overview

The app has no passwords of its own. It signs users in through the Amalitech SSO
(`environment.ssoBaseUrl`). All the logic is in `src/app/core/services/auth/auth.service.ts`.

| SSO endpoint | Used for |
|---|---|
| `/v2/login` | Browser redirect that starts the sign-in |
| `/login-token` | Exchanges the SSO session for the app tokens |
| `/refresh-token` | Gets a new token when the current one has expired |
| `/logout` | Ends the SSO session (browser redirect) |

### Cookies and storage

Tokens are stored in cookies (through `js-cookie`), not in `localStorage`.

| Cookie | Content | Expires |
|---|---|---|
| `app-token` | JWT used as the Bearer token | At the JWT `exp` time |
| `login-hint` | Hint passed back to the SSO | With the app token |
| `ms-refresh-token` | Refresh token, set only if the SSO returns one | After 1 day |

Cookies use `path=/`. On https they are `secure` with `sameSite=None`; otherwise `sameSite=Lax`.

`localStorage` holds only two flags: `post-login-redirect` (where to send the user after sign-in)
and `post-logout` (set at logout, see below). `sessionStorage` is not used for authentication.

The token getter decodes the JWT with `jwt-decode` and returns `null` if the token is missing, has no
`exp`, or has expired. `isAuthenticated` is true when a token is returned.

## 2. The sign-in sequence

```
User opens a URL
   │
   ▼
App starts ── initializeAuth()
   │   1. valid token already?            → done
   │   2. post-logout flag set?           → clear it, stay signed out
   │   3. otherwise POST /login-token     → store the cookies on success
   ▼
authGuard
   │   authenticated?                     → continue
   │   else try refresh()                 → continue on success
   │   else save the URL, go to /login
   ▼
/login ── "Sign in" button ── browser goes to SSO /v2/login ── SSO redirects back
   │
   ▼
Root route '' ── goes to the saved URL, or /dashboard
```

Details:

- **Startup:** `initializeAuth` runs before the first route. Errors are swallowed, and the
  `authGuard` then sends an unauthenticated user to `/login`.
- **After sign-in:** the empty route redirects to `consumePostLoginRedirect()` or `dashboard`.
- **Refresh:** `refresh()` posts to `/refresh-token` (with the refresh cookie if present). Concurrent
  calls share one request. On failure the auth cookies are cleared.
- **Logout:** the navbar calls `logout()`. It clears the cookies, sets `post-logout=1` (so the next
  start does not silently sign the user straight back in), and redirects to the SSO `/logout`.

## 3. Guards and the interceptor

| Piece | File | Behaviour |
|---|---|---|
| `authGuard` | `core/guards/auth.guard.ts` | Allows if authenticated. Otherwise tries a refresh. If that fails, stores the requested URL and goes to `/login`. |
| `roleGuard` | `core/guards/role.guard.ts` | Waits until the current user is loaded, reads `route.data.allowedRoles`, and redirects to the user's home route if the role is not allowed. No `allowedRoles` means allow. |
| `authInterceptor` | `core/interceptors/auth.interceptor.ts` | For `HttpClient` calls other than the SSO: adds the Bearer header. On a 401 it refreshes once and retries. If the refresh fails it logs the user out. |

GraphQL requests do **not** use the interceptor. Apollo has its own `authLink`
(see [architecture.md](architecture.md)), and its error link does not refresh tokens: on
`UNAUTHORIZED` it only shows "Session expired. Please log in again." Token refresh for GraphQL
therefore happens on navigation, through `authGuard`.

### Home route by role

`getHomeRoute(role)` in `src/helpers/permissions.ts` decides where a role lands when it is blocked
from a page:

| Role | Home route |
|---|---|
| Stakeholder | `/my-surveys` |
| Employee | `/welcome` |
| Everyone else | `/dashboard` |

## 4. Roles

`UserRole` in `src/app/core/enums/user-role.enum.ts`:

| Role | Value | Typical purpose |
|---|---|---|
| Admin | `ADMIN` | Full access, role management, framework creation and deletion |
| Delivery Coach | `DELIVERY_COACH` | PIs, scoring frameworks, metrics, templates, Sonar and stakeholder data |
| Staffing Team | `STAFFING_TEAM` | Resources, utilization periods, bonus calculation, caps, bonus configuration |
| Finance | `FINANCE` | Bonus review, finalization, closing periods, bonus expenditure |
| Stakeholder | `STAKEHOLDER` | Answers feedback surveys only |
| Employee | `EMPLOYEE` | Sees the welcome page only |

The current user's `role` and `fullName` are signals on `UserService`
(`core/services/user/user.service.ts`). They are loaded at startup by the `GetCurrentUser` query and
refreshed with `reload()`.

### Role groups

`src/helpers/permissions.ts` exports reusable groups. Use these instead of listing roles inline.

| Constant | Members |
|---|---|
| `ADMIN_ONLY` | Admin |
| `ADMIN_AND_DELIVERY_COACH` | Admin, Delivery Coach |
| `DELIVERY_COACH_ONLY` | Delivery Coach, **Admin** (the name is misleading, it includes Admin) |
| `ADMIN_AND_STAFFING` | Admin, Staffing Team |
| `ADMIN_DC_AND_STAFFING` | Admin, Delivery Coach, Staffing Team |
| `FINANCE_ONLY` | Finance |
| `ADMIN_AND_FINANCE` | Admin, Finance |
| `ADMIN_DELIVERY_COACH_AND_FINANCE` | Admin, Delivery Coach, Finance |
| `ADMIN_STAFFING_AND_FINANCE` | Admin, Staffing Team, Finance |
| `MANAGEMENT_ONLY` | Admin, Delivery Coach, Staffing Team, Finance |
| `STAKEHOLDER_ONLY` | Stakeholder |

There is no group for Employee. Helpers: `hasRole(role, allowedRoles)` and `getHomeRoute(role)`.

## 5. Hiding actions in templates

Use the structural directive `*autsHasRole` to show an element only to some roles:

```html
<auts-button *autsHasRole="canManageBonusPeriod" label="Create Bonus Period" ... />
```

```ts
protected readonly canManageBonusPeriod = ADMIN_AND_STAFFING;
```

The directive also shows the element while the role is still empty (the user is still loading), so
buttons do not flash in and out. For logic in code use `hasRole(this._userService.role(), GROUP)`.

> Client-side checks are a convenience, not security. The backend enforces authorisation and
> answers with a `FORBIDDEN` error, which the Apollo error link turns into a toast and, if needed,
> a redirect.

## 6. Access matrix by area

`✔` means the route guard allows the role. Some actions inside a screen are narrower, see
[features.md](features.md).

| Area | Admin | Delivery Coach | Staffing | Finance | Stakeholder | Employee |
|---|:-:|:-:|:-:|:-:|:-:|:-:|
| Dashboard: Overview | ✔ | ✔ | | | | |
| Dashboard: Allocation Trends | ✔ | | ✔ | | | |
| Dashboard: Bonus Expenditure | ✔ | | ✔ | ✔ | | |
| Resources: Projects, Employees | ✔ | ✔ | ✔ | | | |
| Resources: Clock-IT | ✔ | | ✔ | | | |
| Resources: Sonar, Stakeholders | ✔ | ✔ | | | | |
| Resources: ARM Services (tab shown to) | ✔ | ✔ | | | | |
| PI (all pages) | ✔ | ✔ | | | | |
| Utilization Period (list and detail) | ✔ | | ✔ | ✔ | | |
| Bonus Calculator | ✔ | | ✔ | ✔ | | |
| Configurations: Scoring Frameworks, Global Metrics, Feedback Templates | ✔ | ✔ | | | | |
| Configurations: New Scoring Framework | ✔ | | | | | |
| Configurations: Role Management, Bonus Configuration | ✔ | | ✔ | | | |
| Configurations: Audit Log | ✔ | ✔ | ✔ | ✔ | | |
| My Surveys | any signed-in user | | | | | |
| Welcome | any signed-in user | | | | | |
