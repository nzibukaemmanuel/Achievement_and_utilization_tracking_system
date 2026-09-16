# Detailed Documentation: `ci/scripts/deploy-remote.sh`

> **Superseded for the ARMS migration.** This describes the legacy EC2 deployment
> (docker on a single host, host-level nginx + certbot TLS). The current target is
> EKS behind NGINX Gateway Fabric, with TLS terminated at the NLB by an ACM
> certificate — see [`docs/arms-eks.md`](arms-eks.md).

`ci/scripts/deploy-remote.sh` is the script the Jenkinsfile's "Deploy to EC2" stage dispatches to the frontend EC2 host via AWS SSM (`AWS-RunShellScript`, runs as root). It provisions the host-level nginx/certbot TLS termination, ships the observability bundle, and — the part this document focuses on — pulls, **smoke-tests**, and promotes the application container.

Unlike the backend's `deploy-ec2.sh` (sent over SSH as an inline double-quoted string), the Jenkinsfile reads this file's raw bytes with `readFile(...)`, prepends an `export VAR='...'` preamble, and passes the whole thing through Groovy's `JsonOutput.toJson(...)` before dispatching via SSM. There is no shell-in-shell string interpolation to worry about here — whatever is valid standalone bash in this file is exactly what runs on the host.

---

## 1. Architecture

```
Internet ──443──> Host nginx (TLS termination) ──http──> 127.0.0.1:APP_PORT ──> container :8080
                      │
                      └── /.well-known/acme-challenge/ → /var/www/certbot
```

- dev and staging **share the same EC2 host**, each owning its own nginx vhost file and its own `APP_PORT` (per-env loopback port), routed by nginx's name-based virtual hosting.
- The application container is bound to `127.0.0.1` only — never directly reachable from the internet.

## 2. Required / Optional env vars

| Variable | Required | Purpose |
| --- | --- | --- |
| `OBS_BUNDLE` | Yes | base64-encoded tarball of the `observability/` directory |
| `LOKI_USERNAME` / `LOKI_PASSWORD` | Yes | basic-auth credentials for pushing logs to the central Loki |
| `BACKEND_HOST` / `BACKEND_PORT` | Yes | backend reverse-proxy upstream |
| `REGISTRY` | Yes | ECR registry hostname |
| `DEPLOY_IMAGE` | Yes | full `image:tag` to deploy |
| `AWS_REGION` | Yes | region for ECR login |
| `APP_PORT` | Yes | loopback port the **production** container publishes to |
| `CONTAINER` | Yes | production container name (e.g. `auts-frontend-dev`) |
| `SERVER_NAME` | Yes | public hostname (e.g. `auts-frontend.amalitech-dev.net`) |
| `CERTBOT_EMAIL` | Yes | Let's Encrypt account/renewal email |
| `SMOKE_TEST_PORT` | No | loopback port for the pre-promotion smoke-test container. Default: **`APP_PORT + 10000`** |
| `SMOKE_TEST_MAX_ATTEMPTS` | No | health-check polls before giving up (default `30`) |
| `SMOKE_TEST_SLEEP_SECONDS` | No | delay between polls, seconds (default `5`) |

> The smoke-test port deliberately derives from each environment's own `APP_PORT` rather than a single fixed constant. Since dev and staging coexist on the same host, a shared hardcoded port could collide if both environments happened to deploy around the same time; deriving from `APP_PORT` keeps every environment's smoke test on its own private port.

## 3. Execution Flow

```
Extract observability bundle → boot telemetry stack (Loki/Promtail)
        │
        ▼
Ensure host nginx + certbot installed
        │
        ▼
Phase 1: HTTP-only vhost (serves ACME challenge)
        │
        ▼
Issue Let's Encrypt certs if missing (frontend + backend hostnames)
        │
        ▼
Phase 2: full HTTPS reverse-proxy vhost + security headers
        │
        ▼
Install certbot renewal cron
        │
        ▼
ECR login + docker pull (new image)
        │
        ▼
┌───────────────────────────────────────────┐
│ Pre-promotion smoke test                   │
│  - run new image as <CONTAINER>-smoketest  │
│  - poll http://127.0.0.1:<port>/health     │
│  - unhealthy → print diagnostics, exit 1   │
│    (production container untouched)        │
│  - healthy   → remove smoke-test container │
└──────────────────┬──────────────────────────┘
                   ▼ (only reached if healthy)
docker rm -f "$CONTAINER" (unconditional swap)
docker run -d --name "$CONTAINER" ... (promote)
        │
        ▼
docker image prune -f
```

The nginx/certbot/observability steps are unchanged from before and are not repeated in detail here — see the script itself and `docs/ssl-setup.md` for the TLS/certbot side. This document covers the application-container section, which previously did an **unconditional** `docker rm -f "$CONTAINER"` immediately after `docker pull`, meaning a broken image replaced the working one before anything checked whether it actually worked. The gap: the pipeline's own "Smoke Test" stage only runs *after* this promotion, against the public URL — so a bad image was live (and broken) for the entire window until that stage caught it.

## 4. Pre-promotion smoke test — step by step

```bash
docker pull "$DEPLOY_IMAGE"

SMOKE_CONTAINER="${CONTAINER}-smoketest"
SMOKE_PORT="${SMOKE_TEST_PORT:-$((APP_PORT + 10000))}"
SMOKE_MAX_ATTEMPTS="${SMOKE_TEST_MAX_ATTEMPTS:-30}"
SMOKE_SLEEP_SECONDS="${SMOKE_TEST_SLEEP_SECONDS:-5}"

docker rm -f "$SMOKE_CONTAINER" 2>/dev/null || true
docker run -d --name "$SMOKE_CONTAINER" \
  -e BACKEND_HOST="$BACKEND_HOST" \
  -e BACKEND_PORT="$BACKEND_PORT" \
  -e BACKEND_SERVER_NAME="$BACKEND_SERVER_NAME" \
  -p 127.0.0.1:"${SMOKE_PORT}":8080 \
  "$DEPLOY_IMAGE"
```
Boots the freshly-pulled image as a disposable container, bound to its own loopback port, with the same env vars the production container would get. The running production container (still on `APP_PORT`) is completely unaffected.

```bash
while [ "$attempt" -lt "$SMOKE_MAX_ATTEMPTS" ]; do
  status="$(curl -s -o /dev/null -w '%{http_code}' -m 5 "http://127.0.0.1:${SMOKE_PORT}/health" || echo "000")"
  [ "$status" = "200" ] && { healthy=true; break; }
  sleep "$SMOKE_SLEEP_SECONDS"
done
```
Polls the container's own `/health` endpoint — the same static `return 200 "OK"` location defined in `nginx.conf.template` and already used by the Dockerfile's `HEALTHCHECK`. It's a self-contained check: it validates that the image boots and nginx's `envsubst`-templated config is valid, independent of whether the backend itself is reachable.

```bash
if [ "$healthy" != true ]; then
  # print image, attempt count, last HTTP status, container state + exit code,
  # then the FULL (untruncated) `docker logs` output for the smoke container
  docker rm -f "$SMOKE_CONTAINER" 2>/dev/null || true
  exit 1
fi
docker rm -f "$SMOKE_CONTAINER" 2>/dev/null || true
```
On failure: prints a full diagnostic banner straight into the SSM command output (which the Jenkinsfile retrieves via `aws ssm get-command-invocation` and prints to the Jenkins console), removes the throwaway container, and `exit 1`s. Since the production `docker rm -f "$CONTAINER"` / `docker run` swap hasn't executed yet at this point, **the currently-running production container is left completely untouched** — the SSM command fails, which fails the "Deploy to EC2" Jenkins stage, which fails the build.

On success: the throwaway container is removed and the script falls through to the unchanged promotion step (`docker rm -f "$CONTAINER"` → `docker run -d --name "$CONTAINER" --restart unless-stopped ...`).

## 5. Manual Verification

To simulate this locally against a test host (adjust for your environment):

```bash
export DEPLOY_IMAGE="123456789012.dkr.ecr.eu-west-1.amazonaws.com/auts-frontend-dev:abc1234"
export BACKEND_HOST="10.0.2.245"
export BACKEND_PORT="8080"
export APP_PORT="8000"
export CONTAINER="auts-frontend-dev"
export AWS_REGION="eu-west-1"
export REGISTRY="123456789012.dkr.ecr.eu-west-1.amazonaws.com"

# Optional smoke-test tuning
export SMOKE_TEST_PORT="18000"
export SMOKE_TEST_MAX_ATTEMPTS="30"
export SMOKE_TEST_SLEEP_SECONDS="5"
```

Then run the application-container section of the script directly on the host (the nginx/certbot sections require root and real DNS, so they're normally only exercised via the actual pipeline).

## 6. Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| `Smoke test FAILED: new image never became healthy` in the Jenkins console | New image crashes on boot, or nginx's `envsubst` template produced an invalid config | Read the diagnostic banner in the console output — it includes the smoke-test container's exit code/state and the full `docker logs`. Production is untouched; fix and re-deploy. |
| Smoke Test returns HTTP 000/502 **after** a successful "Deploy to EC2" stage | Host nginx cannot reach the newly-promoted container, or the container crashed after promotion (a failure mode the pre-promotion smoke test does not cover, since it only proves the *previous* image state at pull time) | `docker ps -a` / `docker logs auts-frontend-<env>` on the host via SSM session; check `BACKEND_HOST`/`BACKEND_PORT` are correct. |
| Two environments' smoke tests interfere with each other | Should not happen — `SMOKE_TEST_PORT` defaults to `APP_PORT + 10000`, which is unique per environment as long as each environment's own `APP_PORT` is unique (required already, since both run production containers on the same host) | Confirm the `frontend_app_port` SSM parameter differs between `dev` and `staging`. |
