# Known Issues and Loose Ends

Gaps found while documenting the code (reviewed 2026-11-23, branch `develop`). Each item says whether
it is **confirmed** in the code or **unconfirmed** (read, not proven). Remove an item when it is fixed,
and update the document that describes the behaviour.

## Bugs and behaviour gaps

| # | Area | Issue | Status |
|---|---|---|---|
| 1 | Routing | `/bonus-calculator/bonus-scores` is meant to redirect to `bonus-scores/finance`, but the route `:view` is declared first and matches `bonus-scores` as a view name, so the redirect is never reached and the calculator opens in the staffing view. | Confirmed from the route order. |
| 2 | Bonus Scores page | `/bonus-calculator/bonus-scores/finance` exists but nothing in the templates links to it. | Confirmed (no references found). |
| 3 | Uploads | The upload modal shows "Max 5MB", but no code enforces a file size limit. It is also unclear whether that modal component is used. | Unconfirmed. |
| 4 | Resources | The ARM Services route has no child guard; only the tab is hidden. A Staffing user who types `/resources/arm-services` reaches it (the parent allows Staffing). | Confirmed from the route table. |
| 5 | Dashboard | `allocation-trends` and `bonus-expenditure` tab components contain Delivery Coach branches, but their route guards do not allow Delivery Coach, so those branches cannot run. | Confirmed from the guards. |
| 6 | Role management | The route allows Admin and Staffing, but the **Add User** header button is Admin-only. Whether editing and removing roles is restricted in the row actions was not checked. | Unconfirmed. |
| 7 | Audit log | Whether the backend also filters audit entries by role, or only the frontend limits the entity type list, was not checked. | Unconfirmed. |
| 8 | Session handling | The Apollo error link does not refresh an expired token; it only shows "Session expired". GraphQL calls rely on `authGuard` refreshing on navigation. A long-lived page can therefore show errors until the user navigates. | Confirmed for the error link. |
| 9 | Keyboard navigation | In the date picker grids, arrow-key movement can stop at a disabled (out-of-range) month, year or day, because a disabled button cannot take focus. | Confirmed from the implementation. |

## Dead or unwired code

| # | Item | Detail |
|---|---|---|
| 10 | `AppErrorHandler` | `src/app/core/error-handler/app-error-handler.ts` is never registered (no `ErrorHandler` provider in `app.config.ts`), so uncaught exceptions do not produce its "Something went wrong" toast. Register it or delete it. |
| 11 | `ProjectsPageComponent` | `src/app/pages/projects/pages/projects-page.component.ts` has no route. It uses only seed data and no store or service. The real project screens are under Resources. |
| 12 | `GET_USER` | The query in `user.query.ts` has no non-test usage found (unconfirmed). |
| 13 | Design system CSS | The `copy-styles` script copies `at-design-system.css` and `air-datepicker.css` into `public/build/`, but no reference to them was found in `src` or `angular.json` (unconfirmed). |
| 14 | `commitlint` | `@commitlint/config-conventional` is a dependency, but no commitlint configuration exists. Commit messages are checked by the hook scripts instead. |

## Inconsistencies

| # | Area | Detail |
|---|---|---|
| 15 | Enum folders | `src/app/core/enum/` (one file, `project-type.enum.ts`) and `src/app/core/enums/` both exist. New enums go in `enums/`. |
| 16 | `DELIVERY_COACH_ONLY` | The role group named "Delivery Coach only" also contains Admin. |
| 17 | Naming in the UI | The Utilization Periods button says "Create Bonus Period" while the rest of the UI says "Utilization Period". Fix in pull request #509 (open). |
| 18 | Private member naming | ESLint warns when a private property lacks a leading underscore. Most code follows it (about 230 members) but about 34 do not (for example `UserService`). |
| 19 | `PROJECT-RULES.md` | It asks for `standalone: true` in component decorators, but Angular 21 components are standalone by default and only a few files set it. It also asks for plural folder names, which `core/enum/` breaks (item 15). |
| 20 | Hook branch lists | The Husky hook and `.pre-commit-config.yaml` allow different long-lived branches (see [pre-commit-setup.md](pre-commit-setup.md)). |
| 21 | Husky | The hooks exist in `.husky/`, but there is no `husky` dependency or `prepare` script, so they are not active until `core.hooksPath` is set. |
| 22 | Legacy docs | [deploy-remote-detailed.md](deploy-remote-detailed.md) and [ssl-setup.md](ssl-setup.md) describe the removed EC2 deployment and mention files that no longer exist (`nginx.conf.template`, `BACKEND_HOST`). They are kept for history. |

## Status transitions not driven by the frontend

The frontend never sets a PI to `COMPUTING` or a utilization period to `COMPUTING`; those changes
come from the backend. This is by design, but it means the UI can only react to them (see
[features.md](features.md)).
