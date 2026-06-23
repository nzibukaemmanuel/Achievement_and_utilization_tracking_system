# Pre-Commit Hooks: Developer Guide

This guide covers everything about the pre-commit hook system in this project — what runs, when it runs, how to set it up locally, and how it maps to Jenkins CI.

---

## Table of Contents

1. [Overview](#overview)
2. [Architecture](#architecture)
3. [Directory Structure](#directory-structure)
4. [What Each Check Does](#what-each-check-does)
   - [Prettier](#1-prettier--code-formatting)
   - [ESLint](#2-eslint--code-quality)
   - [TypeScript](#3-typescript-type-check)
   - [Branch Naming Convention](#4-branch-naming-convention-ci-only)
   - [Conventional Commits Validation](#5-conventional-commits-validation-ci-only-pr-builds)
   - [File Hygiene Hooks](#6-file-hygiene-hooks-python-pre-commit)
5. [Local Setup](#local-setup)
6. [Running Checks Manually](#running-checks-manually)
7. [Bypassing Hooks](#bypassing-hooks-emergency-only)
8. [How CI Maps to Local Hooks](#how-ci-maps-to-local-hooks)
9. [Troubleshooting](#troubleshooting)

---

## Overview

Pre-commit hooks are automated quality gates that run **before a commit is recorded by Git**. If any check fails, the commit is aborted and you must fix the issue first.

This project uses **two complementary hook layers**:

| Layer | Tool                 | Trigger                 | Scope                            |
| ----- | -------------------- | ----------------------- | -------------------------------- |
| Local | Husky (shell script) | `git commit`            | Staged achievement-tracker files |
| CI    | Python `pre-commit`  | Jenkins build (Stage 4) | All files in repo                |

Both layers run the same core checks — Prettier, ESLint, TypeScript. Running them locally means you see failures on your machine before they surface in CI, where fixing them costs a full pipeline run.

---

## Architecture

```
Developer Machine                           Jenkins CI
─────────────────────────────────────────   ──────────────────────────────────────────
git commit                                  Stage 2 · Code Quality (parallel, non-fatal)
    │                                           ├── Prettier  →  yarn prettier --check
    ▼                                           ├── ESLint    →  yarn lint
.husky/pre-commit                               └── TypeScript →  yarn tsc --noEmit
    ├── Prettier   (all staged .ts/.html/.scss/.css)
    ├── ESLint     (all staged .ts/.html)    Stage 4 · Pre-commit Checks (fatal on branch/commit violations)
    └── TypeScript (full project type check)     ├── Branch naming validation   ← HARD FAIL
                                                 ├── PR title validation        ← HARD FAIL (PR only)
Commit recorded only if all pass                 ├── Commit message validation  ← HARD FAIL (PR only)
                                                 └── pre-commit run --all-files ← WARNING (soft fail)
                                                         uses .pre-commit-config.yaml
```

The Python `pre-commit` framework in Jenkins runs from `.pre-commit-config.yaml`. It duplicates Stage 2 checks plus adds file hygiene (trailing whitespace, end-of-file newlines, YAML/JSON validation, private key detection).

---

## Directory Structure

```
achievement-utilization-tracking-frontend/      ← git root
├── .husky/
│   └── pre-commit              ← shell script, runs on every local git commit
├── .pre-commit-config.yaml     ← Python pre-commit config, used by Jenkins Stage 4
├── package.json                ← root package: installs Husky only
├── Jenkinsfile                 ← CI/CD pipeline (see stages 2 and 4)
└── achievement-tracker/
    ├── eslint.config.js        ← ESLint flat config (ESLint 9 + Angular rules)
    ├── .prettierrc             ← Prettier formatting rules
    ├── tsconfig.json           ← TypeScript strict compiler config
    └── package.json            ← achievement-tracker scripts: lint, format:check, format:fix
```

---

## What Each Check Does

### 1. Prettier — Code Formatting

**Files:** `src/**/*.ts`, `src/**/*.html`, `src/**/*.scss`, `src/**/*.css`
**Config:** `achievement-tracker/.prettierrc`
**Command:** `yarn prettier --check "src/**/*.{ts,html,scss,css}"`

Prettier enforces a single, consistent code style across all contributors. It is opinionated by design — there is no per-author variation. The key rules in this project:

| Rule          | Value     | Effect                                |
| ------------- | --------- | ------------------------------------- |
| `printWidth`  | 100       | Lines wrap at 100 characters          |
| `singleQuote` | true      | TypeScript files use `'` not `"`      |
| HTML parser   | `angular` | Angular template syntax is understood |

The hook runs `--check` (read-only). It reports which files need formatting but **does not auto-fix**. Fix formatting manually and re-stage:

```bash
cd achievement-tracker
yarn format:fix     # rewrites files in-place
git add -u             # re-stage the formatting changes
```

---

### 2. ESLint — Code Quality

**Files:** `src/**/*.ts`, `src/**/*.html`
**Config:** `achievement-tracker/eslint.config.js`
**Command:** `yarn eslint src/`

ESLint checks for code quality issues beyond formatting. This project uses ESLint 9 flat config with three rule sets stacked:

#### Rule sets (applied in order)

1. **`@eslint/js` recommended** — standard JavaScript rules: no unused variables, no undef, etc.
2. **`typescript-eslint` recommended + stylistic** — TypeScript-specific rules:
   - No `any` types (`@typescript-eslint/no-explicit-any`)
   - Consistent type imports
   - Prefer `interface` over `type` aliases
   - Consistent array type syntax
3. **`angular-eslint` recommended** — Angular-specific rules:
   - `@angular-eslint/component-selector` — components must use `app-` prefix, kebab-case
   - `@angular-eslint/directive-selector` — directives must use `app` prefix, camelCase
   - No direct DOM manipulation (use Angular renderer instead)
   - Template rules: no unused template variables, proper event binding syntax
4. **`angular-eslint` templateAccessibility** — WCAG accessibility rules on HTML templates:
   - Images must have `alt` attributes
   - Interactive elements must be keyboard-accessible
   - Form inputs must have labels

Fix auto-fixable issues:

```bash
cd achievement-tracker
yarn lint:fix       # fixes what ESLint can auto-fix
yarn lint           # re-run to see remaining manual fixes
```

---

### 3. TypeScript Type Check

**Files:** All `*.ts` via `tsconfig.json`
**Command:** `yarn tsc --noEmit`

Runs the TypeScript compiler without emitting any output — pure type checking. This catches errors that ESLint cannot: incorrect generic types, null/undefined passed where non-null is required, missing properties, etc.

The `tsconfig.json` enforces strict mode. Key options:

| Option                       | Effect                                                                   |
| ---------------------------- | ------------------------------------------------------------------------ |
| `strict: true`               | Enables `strictNullChecks`, `noImplicitAny`, `strictFunctionTypes`, etc. |
| `noImplicitOverride`         | Class overrides must use the `override` keyword                          |
| `noImplicitReturns`          | Every code path in a function must return a value                        |
| `noFallthroughCasesInSwitch` | Switch cases must have `break` or `return`                               |
| `strictTemplates`            | Angular templates are type-checked against component inputs/outputs      |
| `strictInjectionParameters`  | Injectable constructor parameters must have type annotations             |

TypeScript errors are never auto-fixable — you must fix them manually. The error output always includes file and line number:

```
achievement-tracker/src/app/app.ts:12:5 - error TS2322: Type 'string' is not assignable to type 'number'.
```

---

### 4. Branch Naming Convention (CI only)

Validated by Jenkins Stage 4 when any branch is built. Valid branch name patterns:

| Pattern                      | Use case                      | Example                      |
| ---------------------------- | ----------------------------- | ---------------------------- |
| `feat/description`           | New feature                   | `feat/user-dashboard`        |
| `fix/description`            | Bug fix                       | `fix/login-redirect`         |
| `chore/description`          | Maintenance                   | `chore/upgrade-dependencies` |
| `docs/description`           | Documentation                 | `docs/update-readme`         |
| `refactor/description`       | Refactoring                   | `refactor/auth-service`      |
| `test/description`           | Tests only                    | `test/coverage-improvements` |
| `hotfix/description`         | Critical production fix       | `hotfix/session-expiry`      |
| `release/description`        | Release preparation           | `release/v2.1.0`             |
| `build/description`          | Build system                  | `build/webpack-config`       |
| `ci/description`             | CI/CD pipeline                | `ci/add-coverage-gate`       |
| `main`, `develop`, `staging` | Protected long-lived branches | —                            |

Branches that do not match any pattern fail the pipeline with a hard error. Rename your branch before pushing:

```bash
git branch -m feat/your-feature-description
git push origin feat/your-feature-description
```

---

### 5. Conventional Commits Validation (CI only, PR builds)

On pull requests, Jenkins validates **both the PR title and every commit message** in the PR against the Conventional Commits format:

```
type(scope): description
```

- **type** — one of: `feat`, `fix`, `chore`, `docs`, `refactor`, `test`, `hotfix`, `release`, `build`, `ci`
- **scope** — optional, in parentheses, lowercase alphanumeric and hyphens: `(auth)`, `(user-profile)`
- **description** — 1–150 characters after the colon or slash

Valid examples:

```
feat: add user achievement dashboard
fix(auth): handle expired session tokens
chore(deps): upgrade Angular to 21.3.0
docs: update pre-commit setup guide
refactor(services): extract HTTP client to shared module
```

Invalid examples (will fail CI):

```
WIP                        ← no type
Update login page           ← no type
feat - add login            ← wrong separator (must be : or /)
FEAT: add login             ← type must be lowercase
feat: add login page [long description that exceeds 150 characters...]
```

These commit messages are permanent — write them to explain **why** the change was made, not just what changed.

---

### 6. File Hygiene Hooks (Python pre-commit)

These run in Jenkins Stage 4 via `.pre-commit-config.yaml`. They are fast, language-agnostic checks:

| Hook                   | What it checks                                            |
| ---------------------- | --------------------------------------------------------- |
| `trailing-whitespace`  | No trailing spaces on any line                            |
| `end-of-file-fixer`    | Every file ends with exactly one newline                  |
| `check-yaml`           | All `.yaml`/`.yml` files are valid YAML                   |
| `check-json`           | All `.json` files are valid JSON                          |
| `check-merge-conflict` | No unresolved `<<<<<<< HEAD` markers in any file          |
| `detect-private-key`   | No private keys accidentally committed                    |
| `no-commit-to-branch`  | Direct commits to `main`, `master`, `staging` are blocked |

These hooks auto-fix the files they check (trailing whitespace, end-of-file newlines). Jenkins then runs `git diff` to show what was auto-fixed and `git checkout -- .` to discard the changes — they are treated as a warning, not a hard failure.

---

## Local Setup

### Prerequisites

- Node.js 20+ and npm 11+
- Git 2.9+ (for `core.hooksPath` support)
- Python 3.8+ (optional — only needed to run `.pre-commit-config.yaml` locally)

### Step 1 — Install Husky (root dependencies)

```bash
# Run from the repository root (where this guide's parent folder is)
yarn install
```

The `prepare` script runs automatically after `yarn install`. It calls `husky`, which configures Git to use `.husky/` as the hooks directory:

```bash
# Verify the hook is wired up
git config core.hooksPath
# Expected output: .husky
```

### Step 2 — Install achievement-tracker dependencies (ESLint, Prettier)

```bash
cd achievement-tracker
yarn install
```

This installs ESLint, `angular-eslint`, `typescript-eslint`, `@eslint/js`, and Prettier.

### Step 3 — Make the hook executable

```bash
chmod +x .husky/pre-commit
```

This is required on macOS/Linux. Git will silently ignore a hook that is not executable.

### Step 4 — Test the hook

Make a small change to a achievement-tracker source file and commit:

```bash
echo "// test" >> achievement-tracker/src/app/app.ts
git add achievement-tracker/src/app/app.ts
git commit -m "test: verify pre-commit hooks"
```

You should see output like:

```
Pre-commit: running achievement-tracker quality checks...
  [1/3] Prettier formatting check...
  [2/3] ESLint...
  [3/3] TypeScript type check...
  All checks passed!
[ci/your-branch abc1234] test: verify pre-commit hooks
```

If any check fails, the commit is aborted and you see the error with a fix suggestion.

### Step 5 (optional) — Set up Python pre-commit locally

This replicates Jenkins Stage 4 exactly on your machine:

```bash
# From the repository root
python3 -m venv venv
source venv/bin/activate         # Windows: .\venv\Scripts\activate

pip install pre-commit

# Run against every file (same as Jenkins)
pre-commit run --all-files

# Run only against staged files
pre-commit run

# Register as an additional git hook (runs alongside Husky)
pre-commit install
```

---

## Running Checks Manually

All commands run from the `achievement-tracker/` directory:

```bash
cd achievement-tracker

# Formatting
yarn format:check   # report files that need formatting (read-only)
yarn format:fix     # rewrite files to match Prettier rules

# Linting
yarn lint           # report all ESLint violations
yarn lint:fix       # auto-fix fixable violations

# TypeScript
yarn tsc --noEmit       # full project type check

# Run everything in sequence (fails fast on first error)
yarn format:check && yarn lint && yarn tsc --noEmit
```

---

## Bypassing Hooks (Emergency Only)

**Only use this for genuine emergencies** — for example, reverting a breaking commit on `main`. The same checks run in CI. Bypassing locally does not bypass CI; your PR will still fail the pipeline if quality checks are not satisfied.

```bash
# Skip all local git hooks for one commit
git commit --no-verify -m "revert: emergency rollback of breaking auth change"
```

Always explain **why** the hook was bypassed in the commit message.

---

## How CI Maps to Local Hooks

Understanding this mapping prevents "works locally, fails in CI" surprises:

### Stage 2 — Code Quality (Jenkins)

Runs the same three checks as the local Husky hook, but from the `achievement-tracker/` directory (Jenkins workspace context). Failures in Stage 2 are **non-fatal warnings** — the pipeline continues to security and test stages. This is intentional: a formatting issue should not block a security scan.

```groovy
stage('Prettier') {
    yarn prettier --check "src/**/*.{ts,html,scss,css}"
}
stage('ESLint') {
    yarn lint              // ← same as local yarn lint
}
stage('TypeScript Strict Check') {
    yarn tsc --noEmit          // ← same as local yarn tsc --noEmit
}
```

### Stage 4 — Pre-commit Checks (Jenkins)

Runs `.pre-commit-config.yaml` via Python pre-commit. Stage 4 failures for **branch naming and commit messages are hard failures** that abort the build. The `pre-commit run --all-files` call is a soft failure (warnings only).

```groovy
// Hard failures (abort build):
Branch name validation
PR title validation (on pull requests)
Commit message validation (on pull requests)

// Soft failure (warning only):
pre-commit run --all-files --hook-stage pre-commit
```

---

## Troubleshooting

### Hook does not run on commit

```bash
# Check if hooks path is configured
git config core.hooksPath
# If blank, re-run:
yarn prepare

# Check the file is executable
ls -la .husky/pre-commit
# Should show -rwxr-xr-x (executable bit set)
chmod +x .husky/pre-commit
```

### "Prettier found formatting issues"

```bash
cd achievement-tracker
yarn format:fix       # auto-fix formatting
git add -u               # re-stage changed files
git commit               # retry commit
```

To preview what will change before fixing:

```bash
yarn format:check     # shows which files are affected
yarn prettier --write src/app/app.ts   # fix a single file
```

### "ESLint found errors"

```bash
cd achievement-tracker
yarn lint             # see all errors with file:line locations
yarn lint:fix         # auto-fix what ESLint can

# For errors that cannot be auto-fixed, the output tells you exactly
# what rule is violated and on which line. Common ones:
#   @angular-eslint/component-selector   → component selector doesn't use 'app-' prefix
#   @typescript-eslint/no-explicit-any   → replace `any` with a proper type
```

### "TypeScript type errors"

TypeScript errors always include the file path and line number. Common causes:

- **`TS2322: Type 'X' is not assignable to type 'Y'`** — you passed the wrong type to a function or property
- **`TS2531: Object is possibly 'null'`** — add a null check (`if (x)`) before using the value
- **`TS7006: Parameter 'x' implicitly has an 'any' type`** — add an explicit type annotation
- **`TS4114: This member must have an 'override' modifier`** — add `override` to the method

### "Branch naming violation" in Jenkins

```bash
# Rename the current branch
git branch -m feat/your-descriptive-name

# Update the remote tracking branch
git push origin feat/your-descriptive-name
git push origin --delete old-branch-name   # optional cleanup
```

### "yarn lint" fails with "eslint not found"

ESLint is a devDependency in `achievement-tracker/package.json`. Make sure you installed dependencies:

```bash
cd achievement-tracker
yarn install
```

### "angular-eslint" version mismatch warning

`angular-eslint` follows Angular's major version numbering. If you see peer dependency warnings, update `angular-eslint` to match your Angular version:

```bash
cd achievement-tracker
yarn install angular-eslint@21 --save-dev   # for Angular 21
```

### Python `pre-commit` fails with "command not found"

The Python virtual environment must be activated:

```bash
source venv/bin/activate     # macOS/Linux
.\venv\Scripts\activate      # Windows
pre-commit run --all-files
```
