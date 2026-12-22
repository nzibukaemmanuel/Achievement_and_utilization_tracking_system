# UI Components and Styling

The reusable pieces: UI kit, composite components, layouts, directives, helpers, icons, and the
Tailwind setup. Check here before building anything new, and read
[`PROJECT-RULES.md`](../PROJECT-RULES.md) for the mandatory rules.

All components are standalone and `OnPush`, with selectors prefixed `auts-` (directive selectors use
the camelCase prefix `auts`). Inputs and outputs use `input()`, `output()` and `model()`.

## 1. UI kit (`src/app/shared/ui-kit`)

Generic primitives, exported through `ui-kit/index.ts`.

| Selector | Purpose | Key inputs | Outputs |
|---|---|---|---|
| `auts-button` | Every button and link | `label`, `variant`, `disabled`, `type`, `icon`, `iconPosition`, `iconSize`, `link`, `fullWidth`, `compact`, `loading`, `ariaLabel` | `clicked` |
| `auts-icon` | SVG icon (section 5) | `name`, `size` (default 24) | |
| `auts-table` | Generic data table | `items`, `columns`, `rowActions`, `statusConfig`, `groups`, `selectable`, `openMenuId`, `emptyMessage`, `title`, `compact`, `stickyHeaderMaxHeight`, `minTableWidth`, and more | `menuToggle`, `menuClose`, `cellEdit`, `cellEditCommit`, `rowClick`, `selectionChange` |
| `auts-pagination` | Pager | `currentPage`, `totalPages`, `pageRangeEnd`, `totalItems`, `pageSize`, `pageNumbers`, `pageSizeOptions` | `prevClicked`, `nextClicked`, `pageClicked`, `pageSizeChanged` |
| `auts-modal` | Generic dialog with focus trap and Esc | `title`, `confirmLabel`, `cancelLabel`, `confirmIcon`, `confirmDisabled` | `confirmed`, `cancelled` |
| `auts-dropdown-filter` | Single-select dropdown | `options`, `placeholder`, `width`, `pill`, `hasError`, `clearable`, `openUpward`, `selectedValue` (model) | via the model |
| `auts-dropdown-menu` | Positioned row-action menu | `options`, `top`, `left` | `selected` |
| `auts-date-picker` | Day or month picker | `placeholder`, `selectedDate`, `mode` (`'day'` or `'month'`), `minDate`, `maxDate`, `hasError`, `disabled`, `openUpward` | `selectedDateChange` |
| `auts-tab-nav` | Tabs | `tabs`, `navClass`, `activeValue` | `tabSelected` |
| `auts-badge` | Coloured pill | `label`, `color` (green, lightBlue, gray, purple, orange, red) | |
| `auts-avatar` | Initials avatar | `initials`, `size` | |
| `auts-card` | Card container | `title`, `subtitle`, `variant` (default, detail, stat) | |
| `auts-spinner` | Loading spinner | `size` (sm, md, lg) | |
| `auts-toast` | Renders the toast list (mounted once in the app shell) | | |
| `auts-tooltip` | Tooltip | `text`, `subtitle`, `position` | |

### The table

`auts-table` takes a list of `TableColumn<T>` (`src/app/core/types/table.types.ts`). The `kind`
decides how a cell renders:

| Kind (`TableColumnKind`) | Cell |
|---|---|
| `text` (default) | Text from `cell(item)`; optional inline editing |
| `template` | Your own `ng-template` through `templateRef` |
| `boxed` | Text in a bordered box |
| `score` | An editable score input with optional error |
| `icon-text` | Text with a clickable icon |
| `badge` | A coloured badge: `cell` returns `{ label, classes }` |

Other table types in the same file: `TableRowAction` (`label`, `handler`, `show`, `disabled`,
`disabledReason`, `danger`), `TableStatusConfig` (status badge colours) and `TableGroup`.

### The date picker

`minDate` and `maxDate` (both optional, default `null`) limit what can be chosen. Months, years and
days outside the range are disabled and cannot be selected by mouse or keyboard, and the select
methods ignore them as well. Months compare by year and month, so the month of `minDate` or `maxDate`
itself stays selectable; days compare by calendar date.

To build a range from two pickers, bind each to the other's value:

```html
<auts-date-picker mode="month" [selectedDate]="start()" [maxDate]="end()" ... />
<auts-date-picker mode="month" [selectedDate]="end()" [minDate]="start()" ... />
```

The Utilization Periods list filter does exactly this, so an end date can never be before the start
date. Arrow-key movement can stop at a disabled cell (see [known-issues.md](known-issues.md)).

## 2. Composite components (`src/app/shared/components`)

| Selector | Purpose | Key inputs | Outputs |
|---|---|---|---|
| `auts-add-modal` | Multi-variant add or edit modal (text input, role change, bonus detail, custom content) | `title`, `variant`, `confirmLabel`, `isValid`, `custom`, `validator`, role and bonus detail inputs | `confirmed`, `cancelled` |
| `auts-confirm-delete-modal` | Destructive confirmation | `message`, `action`, `loading` | `confirmed`, `cancelled` |
| `auts-confirmation-modal` | General confirmation | `title`, `message`, `icon`, `confirmLabel`, `cancelLabel`, `confirmVariant` | `confirmed`, `cancelled` |
| `auts-empty-state` | Illustration with title, description and an optional action slot | `title`, `description`, `illustrationSrc`, `size` (`default` or `large`) | |
| `auts-search-bar` | Debounced search input (300 ms) | `placeholder`, `value`, `inputId`, `size` | `searchChange` |
| `auts-checkbox-dropdown` | Multi-select with an Apply button | `items`, `selected`, `triggerLabel`, `searchable`, `panelPlacement`, `showSelectedCount` | `applied`, `openChange` |
| `auts-breadcrumb` | Breadcrumb | `items` | |
| `auts-eligibility-badge` | Bonus eligibility badge | `status` | |
| `auts-form-renderer` | Renders survey questions in fill or review mode | `questions`, `mode`, `initialAnswers` | (read `answers` and `isValid` signals) |
| `auts-route-progress-bar` | Navigation progress bar | | |
| `auts-coming-soon` | Placeholder page | `title`, `description` | |
| `auts-image` | Image wrapper | `src`, `width`, `height`, `alt`, `priority` | |

`components/index.ts` exports most of these; `auts-form-renderer` and `auts-image` are imported by
their own path.

## 3. Layouts (`src/app/shared/layouts/app-shell`)

| Selector | Purpose |
|---|---|
| `auts-app-shell` | Skip link, toast host, progress bar, sidebar, navbar, `<main id="main-content">`, mobile drawer backdrop |
| `auts-navbar` | Top bar with the user's name and role and the logout action |
| `auts-sidebar` | Navigation. Items come from `DEFAULT_NAV_ITEMS` in `app-sidebar.data.ts` |

## 4. Directives (`src/app/core/directives`)

| Selector | Purpose |
|---|---|
| `*autsHasRole` | Render only for allowed roles (see [auth-and-access-control.md](auth-and-access-control.md)) |
| `[autsNumericOnly]` | Numeric-only input (typing and paste); options allow decimals and percent |
| `[autsAlphanumeric]` | Letters, digits and spaces only; cannot start with a digit |
| `ng-template[autsTableGroupCell]` | Types the `#groupCell` template context inside `auts-table` |

## 5. Icons

```html
<auts-icon name="search" [size]="24" />
```

Icons are SVG files in `public/icons/`, drawn through a CSS mask so they take the surrounding text
colour (`text-brandDarkBlue` and so on). They are `aria-hidden`.

To add an icon:

1. Put the SVG in `public/icons/<name>.svg`.
2. Add `<name>` to the `IconName` union in `src/app/shared/ui-kit/icon/icon.component.ts`.
3. Use `<auts-icon name="<name>" />`.

Do not use inline `<svg>`, an icon library, or `<img src="/icons/...">` in new code.

## 6. Toasts, modals and confirmations

- **Toast:** inject `ToastService` and call `success(msg)`, `error(msg)` or `info(msg)`. Success and
  info disappear after 4 seconds, errors after 8. `<auts-toast />` is mounted once in the shell.
- **Modal:** `<auts-modal title confirmLabel (confirmed) (cancelled)>` with projected content. It is a
  `<dialog>` with a backdrop; clicking outside or pressing Esc emits `cancelled`, Tab is trapped inside,
  and focus returns to the trigger. Show it with `@if (store.showXModal())`. `auts-add-modal` is a
  preconfigured version for common cases.
- **Confirm before a destructive action:** the store keeps `pendingX`; the template shows
  `<auts-confirm-delete-modal>` while it is set and calls `store.confirmX()` or `store.cancelX()`.
- **Empty and no-result states:** use `auts-empty-state`. Keep the first-use message ("Nothing Here
  Yet") for when no records exist at all, and show a separate "No Results Found" state, with a
  **Clear filters** action, when filters or a search match nothing. The bonus calculator and the
  Utilization Periods list both do this.

## 7. Helpers (`src/helpers`)

Pure functions, each with a spec.

| File | Exports |
|---|---|
| `permissions.ts` | Role groups, `hasRole`, `getHomeRoute` |
| `date.utils.ts` | `toLocalIsoDate`, `formatStartDate`, `formatMonthYear`, `shortMonth`, `formatDateLong`, `formatDateShort`, Java date array helpers |
| `pagination.utils.ts` | `PAGE_SIZE` (10), `PAGE_SIZE_OPTIONS` (10, 25, 50, 100), `MIN_ITEMS_TO_PAGINATE` (6), `buildPageNumbers`, `usePagination`, `getPageButtonClasses` |
| `bonus-calculator-url.utils.ts` | Parse and build the bonus calculator URL state |
| `framework-list-url.utils.ts` | Parse and build the framework list URL state |
| `bonus-skips.utils.ts` | Skip reason labels and hints, grouping of skips (months sorted and de-duplicated), filtering, the reason tabs and their counts, which rows a Re-sync can fix, and the Clock-IT dates a re-sync covers |
| `framework.validators.ts` | Mandatory metrics, framework activation validity, known metric name suggestions |
| `pi-code.validators.ts` | `PI-YY.N` format, normalisation, duplicate check |
| `email.validators.ts` | Email format and duplicate checks (stakeholders must be `first.last@amalitech.com`) |
| `string.validators.ts` | Metric and framework name validation |
| `string.utils.ts` | `toInitials`, `toTitleCase`, `camelToTitle` |
| `math.utils.ts` | `roundWeight`, `formatPercent` |
| `objective-score.utils.ts` | Normalise and parse objective scores (strips `%`) |
| `question-config.utils.ts` | Parse choice, matrix and NPS question configuration |
| `project-scores-export.utils.ts` | Build the PI project scores export model |
| `stability-dashboard.utils.ts` | Build the Grafana stability dashboard link |
| `stability-sync.utils.ts` | Summarise stability sync results for toasts |
| `keyboard-nav.utils.ts` | Focus movement helpers for menus and grids |
| `css-var.utils.ts` | `cssVar(name)` reads a CSS custom property |

## 8. Styling

- **Tailwind 4** is configured in `src/styles.css` with `@import 'tailwindcss'` and an `@theme` block.
  There is no `tailwind.config` file and there are no component CSS files. Do not use arbitrary pixel
  values; use theme tokens.
- **Fonts:** Inter (body) and Poppins (headings), loaded from Google Fonts, used as `font-inter` and
  `font-poppins`.
- **Colour tokens** (50 to 900 scales; the 500 step is the bare name): `brandBase`, `brandDarkBlue`,
  `brandError`, `brandGray`, `brandLavender`, `brandOrange`, `brandSuccess`, `brandWarning`,
  `lightBlue`, `indigo`, `pink`, `purple`, `teal`, `ultramarine`. Examples in templates:
  `bg-brandBase-50`, `text-brandDarkBlue`, `border-brandDarkBlue-50`, `text-brandError-700`.
- **Dark mode:** the `.dark` class on `<html>` remaps the colour variables. `ThemeService` stores the
  preference (`light`, `dark` or `system`) and toggles the class.
- **Animations:** `@keyframes auts-*` in `styles.css`, used as `animate.enter` and `animate.leave` in
  templates (fade, fade-scale, dropdown, slide).
- **Design system:** `@amalitechnpm/at-design-system`. The `copy-styles` script (run by `postinstall`
  and `prebuild`) copies its CSS into `public/build/` (git-ignored).

## 9. Building a new component: checklist

1. Check this page and `PROJECT-RULES.md` for something to reuse or extend.
2. Standalone, `OnPush`, selector `auts-...`, explicit `public`, `protected` or `private` members,
   private members prefixed `_`.
3. Types go in `core/types`, static data in `core/data`, never inline in the component.
4. Template only: no business logic, no inline SVG, no hard-coded colours.
5. Add a `.spec.ts` covering creation, inputs and outputs (see [testing.md](testing.md)).
