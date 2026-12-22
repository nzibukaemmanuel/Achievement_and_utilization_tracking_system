# AUTS Frontend Documentation

Documentation for the Achievement Utilization Tracking System (AUTS) frontend. Start with the
repository [`README.md`](../README.md) for a quick start, then use this index.

_Last reviewed against the code on 2026-11-23 (branch `develop`)._

## Where to start

| If you want to... | Read |
|---|---|
| Run the app and make your first change | [Development guide](development-guide.md) |
| Understand how the app is built | [Architecture](architecture.md) |
| Know who can see and do what | [Authentication and access control](auth-and-access-control.md) |
| Learn what each screen does and the business rules behind it | [Features](features.md) |
| Look up a URL, its component and its allowed roles | [Routes](routes.md) |
| Find a store, service or GraphQL operation | [State and data](state-and-data.md) |
| Reuse a component, directive, helper or icon | [UI components and styling](ui-components.md) |
| Write or run tests | [Testing](testing.md) |
| Deploy or debug the pipeline | [Deployment on ARMS EKS](arms-eks.md) |
| Set up commit checks | [Commit hooks](pre-commit-setup.md) |
| See known gaps and loose ends | [Known issues](known-issues.md) |
| Follow the mandatory coding rules | [`PROJECT-RULES.md`](../PROJECT-RULES.md) |

## Document map

| Document | What it covers |
|---|---|
| [development-guide.md](development-guide.md) | Prerequisites, install, running against a backend, scripts, branching, commits, pull requests, quality gates, troubleshooting |
| [architecture.md](architecture.md) | Tech stack, folder layout, bootstrap, state management, data flow, error handling, configuration, styling |
| [auth-and-access-control.md](auth-and-access-control.md) | SSO sign-in, cookies, token refresh, guards, roles, role groups, access matrix |
| [features.md](features.md) | Every feature area: screens, actions, statuses, validation rules, exports |
| [routes.md](routes.md) | Complete route table with titles, components and guards |
| [state-and-data.md](state-and-data.md) | The 18 stores, the services, the GraphQL documents, typing conventions |
| [ui-components.md](ui-components.md) | Shared UI kit, composite components, directives, helpers, icons, toasts, modals, Tailwind tokens |
| [testing.md](testing.md) | Vitest setup, conventions, mocking Apollo, coverage, running tests |
| [arms-eks.md](arms-eks.md) | Jenkins pipeline, Vault-backed configuration, image, Helm chart, environments |
| [pre-commit-setup.md](pre-commit-setup.md) | Husky hooks, the optional Python `pre-commit` config, how they map to CI |
| [known-issues.md](known-issues.md) | Unrouted pages, unwired code, inconsistencies and open questions |

## Legacy documents

These describe the old EC2 deployment and are kept for history only. They are **not** how the app
is deployed today (see [arms-eks.md](arms-eks.md)):

- [deploy-remote-detailed.md](deploy-remote-detailed.md)
- [ssl-setup.md](ssl-setup.md)

## Keeping the docs current

- A change that adds a route, a role restriction, a store, a service or a GraphQL operation should
  update the matching document in the same pull request.
- Facts in these documents come from the code. Where something could not be confirmed it is listed
  in [known-issues.md](known-issues.md) instead of being stated as fact.
- Do not copy secrets or real Vault values into documentation.
