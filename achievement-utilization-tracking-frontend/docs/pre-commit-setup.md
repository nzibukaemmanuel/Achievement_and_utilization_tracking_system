# Commit Checks (Git Hooks)

The repository ships two sets of commit checks. Neither is installed automatically, so set up the
one you want. Whatever you skip locally, CI runs again on the pull request.

## 1. What is checked

| Check | What it enforces | Husky hook | Python `pre-commit` | CI |
|---|---|---|---|---|
| Branch name | `develop`, `testing`, `staging`, `production`, or `<type>/<description>` | yes | yes (different list, see below) | Branch name validation stage |
| Commit message | `type(scope): description` | yes | yes | |
| Prettier | `prettier --check` | yes (when `src/` files are staged) | yes | |
| ESLint | `eslint src/` or `yarn lint` | yes | yes | Check Linters stage |
| TypeScript | `tsc --noEmit` | yes | yes | |
| File hygiene | trailing whitespace, end of file, YAML and JSON validity, merge markers, private keys | | yes | |

### Naming rules

**Branch types:** `feat`, `fix`, `chore`, `docs`, `refactor`, `test`, `hotfix`, `release`, `build`,
`ci`. Format `<type>/<description>`, for example `feat/add-login`, `fix/header-alignment`.

**Commit messages:**

```
<type>(<scope>): <description>
```

- `type` is one of the branch types above.
- `scope` is optional, lowercase letters, digits and hyphens: `fix(bonus-calculator): ...`.
- The separator after the type or scope is `:` (a `/` is also accepted by the regex).
- The description is 1 to 150 characters.
- Messages that start with `Merge branch` are not checked.

Pull request titles follow the same `type(scope): description` convention.

## 2. Option A: Husky hooks (`.husky/`)

The hooks are plain shell scripts in `.husky/`:

- **`pre-commit`:** checks the branch name; then, only if a file under `src/` is staged, runs
  `yarn prettier --check`, `yarn eslint src/` and `yarn tsc --noEmit`, stopping at the first failure.
- **`commit-msg`:** checks the message against the pattern above.

`package.json` has no `husky` dependency and no `prepare` script, so Git does not use these hooks until
you point it at the folder:

```bash
git config core.hooksPath .husky
```

To stop using them: `git config --unset core.hooksPath`.

## 3. Option B: Python `pre-commit` (`.pre-commit-config.yaml`)

An alternative with the same core checks plus file hygiene.

```bash
python3 -m venv venv && source venv/bin/activate
pip install pre-commit
pre-commit run --all-files     # run once against every file
pre-commit install             # run on each commit
pre-commit install --hook-type commit-msg
```

Hooks, in order: `trailing-whitespace`, `end-of-file-fixer`, `check-yaml`, `check-json`,
`check-merge-conflict`, `detect-private-key`, `no-commit-to-branch` (blocks `main`, `master` and
`staging`), branch name check, commit message check, Prettier, ESLint (`yarn lint`) and
`yarn tsc --noEmit`.

> **Inconsistency to be aware of:** this config allows the branches `main`, `develop` and `staging`
> but not `testing` or `production`, while the Husky hook allows `develop`, `testing`, `staging` and
> `production` but not `main`. Committing directly on `testing` or `production` is blocked by this
> config but not by Husky. Day-to-day work happens on `<type>/...` branches, which both accept.

## 4. Running the same checks by hand

```bash
yarn format          # prettier --write src/
yarn lint            # ng lint
yarn lint:fix
yarn tsc --noEmit    # type check
yarn test            # unit tests with coverage
yarn verify          # format, lint:fix, lint, tsc --noEmit, tests with coverage
```

Run `yarn verify` before opening a pull request.

## 5. How CI relates

The Jenkins pipeline (see [arms-eks.md](arms-eks.md)) is the source of truth.

| Stage | Runs on | What it does |
|---|---|---|
| Branch name validation | PRs | `scripts/branch-name-validator.sh` (same type list, plus the four long-lived branches) |
| Packages Validation | PRs | `scripts/packages-validator.js` checks dependencies against a Vault whitelist |
| Check Linters | PRs | `armsNodeLintChecker` |
| Run Tests | PRs to `develop` | `yarn test` |
| SonarQube Code Analysis and Quality | PRs to `develop` | Static analysis; reads `coverage/achievement-tracker/lcov.info` |

CI does not run the Python `pre-commit` config as a dedicated stage.

## 6. Bypassing hooks

`git commit --no-verify` skips local hooks. Use it only in an emergency; CI still runs on the pull
request, so a bad commit fails there and costs a full pipeline run.

## 7. Troubleshooting

| Symptom | Cause and fix |
|---|---|
| Hooks do nothing | Git is not using `.husky/`. Run `git config core.hooksPath .husky`. |
| "Branch does not follow naming convention" | Rename: `git branch -m <type>/<description>`. |
| "Invalid commit message format" | Use `type(scope): description`; scopes are lowercase with hyphens only. |
| Prettier reports every file on Windows | The working copy has CRLF line endings (`core.autocrlf=true`) while Prettier expects LF. The committed (LF) content is usually fine. Check what is committed rather than the working copy, or run `yarn format`. |
| `yarn` cannot fetch `@amalitechnpm/...` | The private registry needs `NPM_TOKEN` in your environment; `.yarnrc.yml` reads it. |
