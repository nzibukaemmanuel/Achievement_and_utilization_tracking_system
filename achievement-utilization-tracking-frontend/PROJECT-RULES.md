# Angular Frontend Engineering Rules

> These are the mandatory rules. For how the app works see [`docs/`](docs/README.md): architecture,
> features, routes, state and data, UI components, testing and the development guide.

## Project Architecture

This project follows a feature-based Angular architecture. The route-level feature grouping folder is called `pages/` (not `features/`) — do not create a `features/` folder.

Structure:

```txt
src/app/
├── core/
├── shared/
├── store/
└── pages/
```

### Rules

- Pages own route-level orchestration; business/domain logic (types, data, services) is centralized in `core/`, not nested per-page.
- Shared contains reusable UI and utilities.
- Core contains app-wide infrastructure.
- Store contains all `@ngrx/signals` `signalStore`s, one per domain (flat, not nested under `pages/`).

## TESTING STRUCTURE RULE

Every component MUST include a .spec.ts file with:

component creation test
input rendering test (if inputs exist)
output/event emission test (if outputs exist)

---

## Component Generation Rules

### Pages

Pages must ONLY contain:

- page orchestration
- state handling
- routing logic
- component composition

Pages must NOT contain:

- huge inline arrays
- large interfaces/types
- SVG markup
- reusable UI blocks
- mock datasets
- formatting utilities
- complex table configs

Extract them properly.

---

## Required Extraction Rules

### Extract into `core/types/<domain>.types.ts`

Move all:

- interfaces
- union types
- enums
- DTOs
- table row typings
- API response typings

Example:

```ts
export interface ProjectMetric {}
```

Do NOT leave large type definitions inside components.

---

### Extract into `core/data/<domain>.data.ts`

Move all:

- mock data
- table seed data
- dropdown options
- navigation configs
- chart data
- static arrays
- dummy responses

Example:

```ts
export const metricFilterOptions = [];
```

---

### Extract into `shared/components`

If UI can be reused more than once, extract it.

Examples:

- filters
- tables
- cards
- modals
- badges
- tabs
- empty states
- loaders
- pagination
- search bars

Never duplicate reusable UI across pages.

---

## SVG and Icons Rules

### NEVER use

- Lucide Angular
- inline SVG
- icon libraries

### ALWAYS use

```txt
public/icons/
```

Icons must be SVG files, rendered through the shared `IconComponent`:

```html
<auts-icon name="search" [size]="24" />
```

`name` is typed against the closed `IconName` union in `icon.component.ts` — add new icon names there when adding a new SVG. Do not inline raw `<svg>` markup, and do not use the older `<img src="/icons/...">` pattern for new code.

---

## Tailwind CSS Rules

### Forbidden

Do NOT use arbitrary values unless absolutely unavoidable.

Forbidden examples:

```html
class="w-[37px]" class="mt-[13px]" class="text-[15px]"
```

### Preferred

Use Tailwind design tokens:

```html
class="w-10" class="mt-3" class="text-sm"
```

### Spacing Consistency

Use spacing scale consistently:

- 2
- 4
- 6
- 8
- 10
- 12
- 16
- 20
- 24

Avoid random spacing values.

---

## Styling Rules

This project uses a global stylesheet.

### IMPORTANT

Do NOT create component CSS/SCSS files.

All reusable or complex styling must go into:

```txt
src/styles.css
```

Component generation should only create:

- `.ts`
- `.html`

No `.css` or `.scss` files.

---

## Variable Naming Rules

All variables and functions MUST be explicitly descriptive:

Variables must describe purpose (e.g., selectedFrameworkId, filteredUsersList)
-Functions must describe actions (e.g., loadUsers(), handleDeleteClick(), calculateScore())

Avoid generic names like:
data
item
temp
value

Variable names must clearly describe purpose.

### Bad

```ts
const data = [];
const item = {};
const temp = '';
const value = '';
```

### Good

```ts
const projectMetrics = [];
const selectedFrameworkFilter = '';
const dashboardStatistics = [];
```

Avoid ambiguous variable names.

---

## Component Complexity Rules

### If template becomes large

Extract reusable sections into components.

Examples:

- table toolbar
- filter groups
- statistics cards
- modal content
- action menus

Avoid massive HTML files.

---

## Angular Best Practices

### Use standalone components

Every component, directive and pipe is standalone. There are no NgModules. In Angular 21 components
are standalone by default, so `standalone: true` does not need to be written in the decorator.

### Prefer signals when appropriate

### Keep components focused

One component = one responsibility.

---

## File Naming Rules

Use kebab-case.

Examples:

```txt
project-metrics-table.component.ts
dashboard-statistics-card.component.ts
```

---

## Folder Naming Rules

Use plural names where appropriate.

Examples:

```txt
icons/
types/
services/
components/
```

---

## Import Rules

Prefer absolute aliases if configured.

Avoid deep relative imports like:

```ts
../../../../shared
```

---

## Reusability Check

Before creating new markup or logic, check:

1. Does this already exist in shared?
2. Can this become reusable?
3. Can this be extracted?

Always prefer reuse over duplication.

---

## Output Expectations for AI Agents

When generating pages or components:

- extract reusable parts
- extract data
- extract types
- use clean naming
- avoid giant files
- avoid inline SVG
- avoid arbitrary Tailwind values
- use shared components
- keep templates maintainable
- follow feature-based architecture

Do not generate quick one-file solutions.
Generate scalable Angular code suitable for enterprise frontend applications.
