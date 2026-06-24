# Authorization — Role-Based Access Control (RBAC)

This guide covers the full authorization model in AUTS: the roles that exist, the permission groups built from them, and every place in the application where those groups are enforced — routes, sidebar, tabs, UI controls, and template directives.

---

## Table of Contents

1. [Roles](#roles)
2. [Permission Groups](#permission-groups)
3. [Core Utilities](#core-utilities)
4. [Route Guards](#route-guards)
5. [Route Access Matrix](#route-access-matrix)
6. [Sidebar Visibility](#sidebar-visibility)
7. [Tab Visibility — Resources Page](#tab-visibility--resources-page)
8. [Tab Visibility — Configurations Page](#tab-visibility--configurations-page)
9. [Write Access — Bonus Configuration](#write-access--bonus-configuration)
10. [Template-Level Enforcement — `autsHasRole` Directive](#template-level-enforcement--autshasrole-directive)
11. [Default Role on Role Removal](#default-role-on-role-removal)
12. [Adding a New Role](#adding-a-new-role)

---

## Roles

Roles are declared as a TypeScript string-literal union in `src/app/core/types/user.types.ts`:

```typescript
export type UserRole = 'ADMIN' | 'DELIVERY_COACH' | 'STAFFING_TEAM' | 'FINANCE';
```

| Role | Display name | Primary area |
|---|---|---|
| `ADMIN` | Admin | Full access everywhere |
| `DELIVERY_COACH` | Delivery Coach | Dashboard, Resources (limited), PI, Configurations |
| `STAFFING_TEAM` | Staffing Team | Resources, PI, Bonus Calculator, Configurations |
| `FINANCE` | Finance | Bonus Calculator only |

> **Removed roles:** `HR` and `EMPLOYEE` are no longer valid roles in the system. Users whose role is `null` (after role removal) are displayed with the fallback role `STAFFING_TEAM` in the role-management table.

---

## Permission Groups

All permission groups are defined in `src/helpers/permissions.ts` and are **readonly arrays of `UserRole`**.

```typescript
export const ADMIN_ONLY:                readonly UserRole[] = ['ADMIN'];
export const ADMIN_AND_DELIVERY_COACH:  readonly UserRole[] = ['ADMIN', 'DELIVERY_COACH'];
export const DELIVERY_COACH_ONLY:       readonly UserRole[] = ['DELIVERY_COACH', 'ADMIN'];
export const ADMIN_AND_STAFFING:        readonly UserRole[] = ['ADMIN', 'STAFFING_TEAM'];
export const ADMIN_DC_AND_STAFFING:     readonly UserRole[] = ['ADMIN', 'DELIVERY_COACH', 'STAFFING_TEAM'];
export const FINANCE_ONLY:              readonly UserRole[] = ['FINANCE'];
export const ADMIN_STAFFING_AND_FINANCE:readonly UserRole[] = ['ADMIN', 'STAFFING_TEAM', 'FINANCE'];
export const MANAGEMENT_ONLY:           readonly UserRole[] = ['ADMIN', 'DELIVERY_COACH', 'STAFFING_TEAM', 'FINANCE'];
```

| Constant | Members |
|---|---|
| `ADMIN_ONLY` | Admin |
| `ADMIN_AND_DELIVERY_COACH` | Admin, Delivery Coach |
| `DELIVERY_COACH_ONLY` | Delivery Coach, Admin |
| `ADMIN_AND_STAFFING` | Admin, Staffing Team |
| `ADMIN_DC_AND_STAFFING` | Admin, Delivery Coach, Staffing Team |
| `FINANCE_ONLY` | Finance |
| `ADMIN_STAFFING_AND_FINANCE` | Admin, Staffing Team, Finance |
| `MANAGEMENT_ONLY` | Admin, Delivery Coach, Staffing Team, Finance |

---

## Core Utilities

### `hasRole(userRole, allowedRoles)`

**File:** `src/helpers/permissions.ts`

```typescript
export function hasRole(userRole: string, allowedRoles: readonly string[]): boolean {
  return allowedRoles.includes(userRole);
}
```

The single source-of-truth for all role checks. Returns `true` if `userRole` is present in `allowedRoles`. Used by route guards, computed signals, and the structural directive.

### `UserService.role()`

**File:** `src/app/core/services/user/user.service.ts`

A readonly Angular signal containing the current user's role string. Populated on app initialisation via the `getCurrentUser` GraphQL query. Pass its value to `hasRole()` to check the current user:

```typescript
hasRole(this.userService.role(), ADMIN_AND_STAFFING)
```

---

## Route Guards

### `roleGuard`

**File:** `src/app/core/guards/role.guard.ts`

An Angular `CanActivateFn` that reads `allowedRoles` from the route's `data` object and checks the current user's role:

```typescript
export const roleGuard: CanActivateFn = async (route) => {
  await user.userLoaded;                                   // wait for role to load
  const allowedRoles = route.data?.['allowedRoles'];
  if (hasRole(user.role(), allowedRoles)) return true;
  return router.createUrlTree([getHomeRoute(user.role())]); // redirect on failure
};
```

**Redirect targets** (`getHomeRoute`):

| Role | Redirect destination |
|---|---|
| `STAFFING_TEAM` | `/bonus-calculator` |
| `FINANCE` | `/bonus-calculator` |
| All others | `/dashboard` |

**Usage on routes:**

```typescript
{
  path: 'resources',
  canActivate: [roleGuard],
  data: { allowedRoles: ADMIN_DC_AND_STAFFING },
  loadComponent: () => import('...'),
}
```

### `authGuard`

**File:** `src/app/core/guards/auth.guard.ts`

Wraps the entire application shell. Ensures the user is authenticated before any role check runs. Fires before `roleGuard`.

---

## Route Access Matrix

| Route | Path | Permission group | Allowed roles |
|---|---|---|---|
| Dashboard | `/dashboard` | `ADMIN_AND_DELIVERY_COACH` | Admin, Delivery Coach |
| Resources | `/resources` | `ADMIN_DC_AND_STAFFING` | Admin, Delivery Coach, Staffing Team |
| PI | `/pi/**` | `ADMIN_DC_AND_STAFFING` | Admin, Delivery Coach, Staffing Team |
| Bonus Calculator | `/bonus-calculator/**` | `ADMIN_STAFFING_AND_FINANCE` | Admin, Staffing Team, Finance |
| Configurations (parent) | `/configurations` | `ADMIN_DC_AND_STAFFING` | Admin, Delivery Coach, Staffing Team |
| — Scoring Frameworks | `/configurations/scoring-frameworks` | `ADMIN_AND_DELIVERY_COACH` | Admin, Delivery Coach |
| — Role Management | `/configurations/role-management` | `ADMIN_AND_STAFFING` | Admin, Staffing Team |
| — Bonus Configuration | `/configurations/bonus-configuration` | `ADMIN_DC_AND_STAFFING` | Admin, Delivery Coach, Staffing Team |
| — Audit Log | `/configurations/audit-log` | `ADMIN_AND_DELIVERY_COACH` | Admin, Delivery Coach |

**Configurations default redirect** (`/configurations` → `''`):

```typescript
redirectTo: () => {
  if (hasRole(role, ADMIN_AND_DELIVERY_COACH)) return 'scoring-frameworks';
  if (hasRole(role, ADMIN_AND_STAFFING))       return 'role-management';
  return 'bonus-configuration';
}
```

---

## Sidebar Visibility

**File:** `src/app/shared/layouts/app-shell/components/app-sidebar.data.ts`

Each nav item carries an `allowedRoles` array. The sidebar renders only items the current user's role is present in.

| Nav item | Permission group | Visible to |
|---|---|---|
| Dashboard | `ADMIN_AND_DELIVERY_COACH` | Admin, Delivery Coach |
| Resources | `ADMIN_DC_AND_STAFFING` | Admin, Delivery Coach, Staffing Team |
| PI | `ADMIN_DC_AND_STAFFING` | Admin, Delivery Coach, Staffing Team |
| Bonus Calculator | `ADMIN_STAFFING_AND_FINANCE` | Admin, Staffing Team, Finance |
| Configurations | `ADMIN_DC_AND_STAFFING` | Admin, Delivery Coach, Staffing Team |

---

## Tab Visibility — Resources Page

**File:** `src/app/pages/resources/pages/resources-page.component.ts`

Tabs are filtered at runtime via a `visibleTabs` computed signal. Two tabs have role gates:

```typescript
protected readonly canSeeSonarTab  = computed(() => hasRole(this.userSvc.role(), ADMIN_AND_DELIVERY_COACH));
protected readonly canSeeClockItTab = computed(() => hasRole(this.userSvc.role(), ADMIN_AND_STAFFING));

protected readonly visibleTabs = computed(() =>
  RESOURCE_PAGE_TABS.filter(
    (t) =>
      (t.id !== 'sonar-projects' || this.canSeeSonarTab()) &&
      (t.id !== 'clock-it'       || this.canSeeClockItTab()),
  ),
);
```

| Tab | Permission group | Admin | Delivery Coach | Staffing Team |
|---|---|:---:|:---:|:---:|
| Projects | _(all Resources roles)_ | ✓ | ✓ | ✓ |
| Clock-IT Data | `ADMIN_AND_STAFFING` | ✓ | ✗ | ✓ |
| Employees | _(all Resources roles)_ | ✓ | ✓ | ✓ |
| Sonar Projects | `ADMIN_AND_DELIVERY_COACH` | ✓ | ✓ | ✗ |

The same `canSeeSonarTab` and `canSeeClockItTab` computed signals guard the `isVisible` check in `ngOnInit`, so a deep-linked `?tab=clock-it` URL is silently ignored for Delivery Coach and falls back to the default active tab.

---

## Tab Visibility — Configurations Page

**File:** `src/app/pages/configurations/pages/configurations-shell.component.ts`

Tabs on the Configurations shell are controlled by four computed signals:

```typescript
protected readonly canAccessScoringFrameworks = computed(() =>
  hasRole(this.userService.role(), ADMIN_AND_DELIVERY_COACH));

protected readonly canAccessStaffingTabs = computed(() =>
  hasRole(this.userService.role(), ADMIN_AND_STAFFING));

protected readonly canSeeBonusTab = computed(() =>
  hasRole(this.userService.role(), ADMIN_DC_AND_STAFFING));

protected readonly canAccessAuditLog = computed(() =>
  hasRole(this.userService.role(), ADMIN_AND_DELIVERY_COACH));
```

| Tab | Visible to |
|---|---|
| Scoring Frameworks | Admin, Delivery Coach |
| Role Management | Admin, Staffing Team |
| Bonus Configuration | Admin, Delivery Coach, Staffing Team |
| Audit Log | Admin, Delivery Coach |

---

## Write Access — Bonus Configuration

**File:** `src/app/pages/configurations/pages/bonus-configuration/bonus-configuration-page.component.ts`

The Bonus Configuration page is accessible to Admin, Delivery Coach, and Staffing Team, but only Admin and Staffing Team can **edit** amounts:

```typescript
protected readonly isReadOnly = computed(
  () => !hasRole(this.userService.role(), ADMIN_AND_STAFFING),
);
```

When `isReadOnly()` is `true`:

- Amount cells render as static text spans (no `<input>`)
- The edit-mode info banner is hidden
- The **Save** and **Cancel** buttons in the shell toolbar are hidden (`canEditBonusConfig = canAccessStaffingTabs`)

| Role | Can view | Can edit |
|---|:---:|:---:|
| Admin | ✓ | ✓ |
| Delivery Coach | ✓ | ✗ |
| Staffing Team | ✓ | ✓ |

---

## Template-Level Enforcement — `autsHasRole` Directive

**File:** `src/app/core/directives/has-role.directive.ts`

A structural directive for conditionally rendering DOM elements based on role:

```html
<button *autsHasRole="['ADMIN', 'STAFFING_TEAM']">
  Delete record
</button>
```

Internally calls `hasRole(userService.role(), allowedRoles)` inside an Angular `effect()`. The element is added to the DOM when the user's role matches and removed when it does not. While the role is loading (empty string), the element is shown to avoid a flash of empty UI.

```typescript
@Input() public set autsHasRole(roles: readonly string[]) {
  this.allowedRoles = roles;
}
```

---

## Default Role on Role Removal

**File:** `src/app/store/role-management.store.ts`

When a user's role is removed via the Role Management page, the backend removes the role assignment and returns the updated user with `role: null`. The store maps `null` to the display fallback `'STAFFING_TEAM'`:

```typescript
role: u.role ?? 'STAFFING_TEAM',
```

This means a role-less user appears in the table as Staffing Team until a new role is explicitly assigned. It does **not** grant them any actual Staffing Team access — that is determined by the live `getCurrentUser` query at next login.

---

## Adding a New Role

Follow these steps when the backend introduces a new role:

1. **`src/app/core/types/user.types.ts`** — add the string literal to `UserRole`
2. **`src/helpers/permissions.ts`** — add the role to any relevant permission group(s), or create a new group constant
3. **`src/app/core/data/role-management.data.ts`** — add an entry to `ROLE_LABELS` and `ROLE_OPTIONS`
4. **`src/app/core/guards/role.guard.ts`** — add a case to `getHomeRoute()` if the role needs a non-default landing page
5. **`src/app/routes/app.routes.ts`** — update any route `allowedRoles` arrays that the new role should access
6. **`src/app/shared/layouts/app-shell/components/app-sidebar.data.ts`** — update nav item `allowedRoles` arrays
7. **Review tab and write-access gates** — check `resources-page.component.ts` and `bonus-configuration-page.component.ts` for any computed signals that need updating
8. **Update specs** — add or update permission group tests in `src/helpers/permissions.spec.ts` and any component spec mocks that provide `AuditLogService` or `UserService`
