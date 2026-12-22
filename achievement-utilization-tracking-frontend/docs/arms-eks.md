# Deployment — ARMS EKS

The frontend deploys to the ARMS platform: Jenkins (`arms-jenkins.amalitech-dev.net`) installs
dependencies, builds the Angular bundle with the environment baked in from Vault, packages it
into an nginx image, pushes to ECR and rolls a Helm release on EKS. There is no EC2 host, no
`docker compose`, no host-level nginx and no certbot in this path.

## Environments

| Branch | Namespace | ECR repository | Hostname |
|---|---|---|---|
| `testing` | `microfrontend-testing` | `arms-microfrontend-testing` | `arms-auts-frontend-test.amalitech-dev.net` |
| `staging` | `microfrontend-staging` | `arms-microfrontend-staging` | `arms-auts-frontend-stage.amalitech-dev.net` |
| `production` | `microfrontend-production` | `arms-microfrontend-production` | `arms-auts.amalitech.org` |

`develop` is the integration branch and does not deploy. Promotion is
`develop → testing → staging → production`, one environment at a time, by PR.

`armsSetupPipeline` derives the ECR repo, cluster, namespace, target account and image tag from
the branch name — none of it is hardcoded in the Jenkinsfile.

## Pipeline

Thirteen stages, the ARMS standard for a microfrontend (same shape as `hilfe-v2-frontend`,
`arms-frontend-pro` and the rest):

| Stage | Runs on |
|---|---|
| Setup Pipeline | every build |
| Branch name validation | PRs |
| Packages Validation | PRs |
| Check Linters | PRs |
| Run Tests | PRs to `develop` |
| SonarQube Code Analysis | PRs to `develop` |
| SonarQube Code Quality | PRs to `develop` |
| Install Dependencies | deploy branches |
| Build Application | deploy branches |
| Build Image | deploy branches |
| Scan Image (Trivy) | deploy branches |
| Push to ECR | deploy branches |
| Deploy (`armsHelmDeploy`) | deploy branches |

Yarn Berry 4.14.1 via corepack. `Packages Validation` reads a dependency whitelist from Vault at
`secret/platform/shared/frontend-whitelist/{env}` and runs `scripts/packages-validator.js`, which
destructures this app's own field — `achievementUtilizationTrackingFrontend`.

## Runtime environment

There is none. The SSO and GraphQL URLs are baked into the bundle at **build** time, and
`nginx.conf` is static, so the pod needs no environment variables, no Secret and no ConfigMap.

`armsBuildNodeApplication(environmentTargetFile: 'src/environments/environment.ts')` overwrites
that file from Vault before `yarn build`, writing one property per key. **The Vault key names are
the TypeScript property names, verbatim and case-sensitive:**

```
secret/{env}/arms-microfrontend/achievement-utilization-tracking-frontend
```

| Key | Example | Notes |
|---|---|---|
| `ssoBaseUrl` | `https://amalitech-sso.amalitech-dev.net` | staging uses `amalitech-sso-stage.amalitech-dev.net` |
| `graphqlUrl` | `https://arms-auts-test.amalitech-dev.net/graphql` | the backend's own hostname per environment |
| `stabilityDashboardUrl` | the Grafana Operational Stability dashboard URL | used when the backend sends no dashboard link for a service |

The private `@amalitechnpm` registry token is **not** one of these keys. Everything under
`vaultEnvPaths` is written into `environment.ts` and shipped to the browser, so the install-time
token comes from `secret/platform/shared/npm` (`npmTokenVaultPath` in the Jenkinsfile) and the
install, lint and test stages run with `useNpmToken: true`. `.yarnrc.yml` reads the token as
`${NPM_TOKEN:-}`.

`src/environments/environment.ts` is **committed** as a typed fallback so `ng test`, `ng lint` and
the type-aware ESLint rules can always resolve `@environments/environment`. The `production`
build configuration deliberately has **no** `fileReplacements` entry, so the Vault-written file is
what gets compiled. Adding one back would silently discard the Vault values.

## Image

`nginx:1.27-alpine` serving the prebuilt `dist/`, as the non-root `nginx` user on port **8080**
(it cannot bind 80), which is what the chart's `service.targetPort` points at. The build happens
in Jenkins, not in the image — the Dockerfile only copies `dist/`.

`nginx.conf` is static: security headers including a CSP, gzip, SPA fallback, aggressive
asset caching, a no-cache `index.html`, and `/health`. The CSP's `connect-src` uses wildcard
origins (`https://*.amalitech-dev.net`, `https://*.amalitech.org`) because the file is baked into
the image and per-environment hosts would otherwise need runtime substitution, which no ARMS
frontend uses.

The old `/api/` reverse proxy and its `BACKEND_HOST` / `BACKEND_PORT` / `BACKEND_SERVER_NAME`
envsubst are gone. Nothing in `src/` ever called `/api/` — Apollo and the auth service both call
absolute URLs from `environment` — so the proxy was dead weight from the EC2 topology, where the
backend sat in a private subnet with no public hostname.

## Chart

`achievement-utilization-tracking-frontend/` — `Chart.yaml`, three templates (Deployment,
Service, HTTPRoute) and one values file per environment. Resources follow the static-nginx
baseline: `cpu: 10m`, `memory: 32Mi` request == limit, no CPU limit.

Ingress is Gateway API: the `HTTPRoute` attaches to the `arms-gateway` Gateway in the
`nginx-gateway` namespace, TLS terminates at the NLB with the wildcard `*.amalitech-dev.net` ACM
certificate, and `external-dns` creates the record from the HTTPRoute hostname. Nothing about DNS
or TLS lives in this repo.

## Observability

Cluster Fluent Bit ships pod logs to Loki; query with
`{kubernetes_namespace_name="microfrontend-testing"}`. The repo-managed promtail/Grafana bundle
that shipped logs from the EC2 host has been deleted.
