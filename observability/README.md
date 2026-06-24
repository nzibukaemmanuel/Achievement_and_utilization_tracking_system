# AUTS Frontend — Monitoring & Observability

This document describes how logs and metrics for the AUTS frontend are
collected, shipped, stored, and visualised.

> **TL;DR** — The AUTS host runs **only lightweight agents** (Promtail,
> node-exporter, cAdvisor). They feed the **central** observability stack
> (Loki + Prometheus + Grafana, repo: `Amali-Tech/infra-monitor`). There is
> **no local Loki/Grafana/Prometheus** on the AUTS host anymore. You view
> everything in the central Grafana at
> **https://grafana-dashboard.amalitech-dev.net** → dashboard
> **“Frontend — Logs & Health”** (`uid: auts-frontend`).

---

## 1. Architecture

```
                         AUTS frontend host (EC2, EIP 18.200.148.61)
        ┌─────────────────────────────────────────────────────────────┐
        │  auts-frontend-dev   auts-frontend-staging   (nginx + SPA)    │
        │        │ stdout/stderr (json-file)                           │
        │        ▼                                                      │
        │   ┌──────────┐   docker stats / host /proc,/sys              │
        │   │ promtail │   ┌───────────────┐   ┌──────────┐           │
        │   └────┬─────┘   │ node-exporter │   │ cAdvisor │           │
        │        │         │   :9100       │   │  :9324   │           │
        └────────┼─────────┴───────┬───────┴───────┬──────────────────┘
                 │ push (HTTPS,           │ scrape (pull, HTTP)
                 │ basic auth)            │
                 ▼                        ▼
   https://loki.amalitech-dev.net   central Prometheus (52.48.203.8)
                 │                        │
                 └──────────┬─────────────┘
                            ▼
                   Central Grafana
            grafana-dashboard.amalitech-dev.net
            (dashboard: "Frontend — Logs & Health")
```

- **Logs** — Promtail tails every container's stdout/stderr on the host and
  **pushes** them to the central Loki over HTTPS with basic auth.
- **Host metrics** — node-exporter exposes host CPU/memory/disk/network on
  `:9100`; the central Prometheus **scrapes** it.
- **Container metrics** — cAdvisor exposes per-container CPU/memory/network on
  `:9324`; the central Prometheus scrapes it.
- **App metrics** — the backend's `/metrics` endpoint is scraped over HTTPS
  (see the backend repo / `infra-monitor`).

The central stack itself (Loki, Prometheus, Grafana, Alertmanager) lives in a
separate AWS account and is managed by the **`Amali-Tech/infra-monitor`** repo.

---

## 2. What runs where

### On the AUTS host — [`docker-compose.yml`](docker-compose.yml)

| Service | Image | Port | Purpose |
|---|---|---|---|
| `promtail` | `grafana/promtail:3.5.0` | — (9080 internal) | Ships container logs to central Loki |
| `node-exporter` | `prom/node-exporter:v1.9.1` | `9100` | Host metrics for central Prometheus |
| `cadvisor` | `gcr.io/cadvisor/cadvisor:v0.49.1` | `9324` | Container metrics for central Prometheus |

Run it:

```bash
cd observability
cp .env.example .env      # fill in central Loki push credentials
docker compose up -d --remove-orphans
```

### Central stack — `Amali-Tech/infra-monitor`

| Component | Endpoint | Notes |
|---|---|---|
| Loki | `https://loki.amalitech-dev.net` (push, basic auth) | S3-backed (`amalitech-loki-logs`), single tenant |
| Prometheus | internal; scrapes AUTS targets | scrape config: `prometheus/scrape-configs/auts/*` |
| Grafana | `https://grafana-dashboard.amalitech-dev.net` | Postgres-backed |
| Alertmanager | — | AUTS alerts route to `benjamin.yankey@amalitech.com` |

---

## 3. Log shipping — [`promtail/config.yml`](promtail/config.yml)

Promtail discovers containers via the Docker socket and pushes to the central
Loki. Credentials come from the environment (`LOKI_USERNAME` / `LOKI_PASSWORD`)
and are expanded with `-config.expand-env=true`.

**Labels attached to every log stream:**

| Label | Value | Source |
|---|---|---|
| `service` | `auts` | client `external_labels` |
| `container` | e.g. `auts-frontend-dev` | docker container name |
| `env` | `dev` / `staging` | derived from the container-name suffix |
| `stream` | `stdout` / `stderr` | docker log stream |

Because the central Loki is **shared** across projects, always scope queries by
`service="auts"` (the dashboard does this everywhere).

---

## 4. The dashboard — “Frontend — Logs & Health”

File: [`grafana/dashboards/frontend-logs.json`](grafana/dashboards/frontend-logs.json)
· `uid: auts-frontend`

**Template variables** (top bar):

| Variable | Datasource | Purpose |
|---|---|---|
| `Loki datasource` | Loki | pick the central Loki |
| `Prometheus datasource` | Prometheus | pick the central Prometheus |
| `Container` | Loki | scope logs to `auts-frontend-*` (default: All) |
| `Node Exporter Job` | Prometheus | which node-exporter target (host metrics) |
| `cAdvisor Job` / `cAdvisor Container` | Prometheus | scope container metrics |
| `Search` | — | free-text log filter (regex, case-insensitive) |

**Panel sections:**

1. **Top stat row** — Log lines / Errors / Warnings / Active containers (Loki),
   plus Host CPU / Memory / Disk / Load (Prometheus).
2. **Host System** — CPU per core, memory breakdown, disk I/O, network I/O,
   load average, filesystem usage (node-exporter).
3. **Container Metrics — cAdvisor** — per-container CPU %, memory working set,
   network rx/tx, OOM events, throttled CPU %.
4. **Log Analysis — Loki** — log volume by stream, error rate by container, and
   the raw log stream.

> The dashboard JSON is the source of truth. To change it, edit the file and
> re-import / re-provision — don't hand-edit in the Grafana UI (changes there
> are lost on the next import).

---

## 5. Deployment (CI/CD)

Deployment is driven by [`../Jenkinsfile`](../Jenkinsfile) →
[`../ci/scripts/deploy-remote.sh`](../ci/scripts/deploy-remote.sh), executed on
the host via SSM `AWS-RunShellScript`:

1. Jenkins tars the `observability/` directory and base64-encodes it.
2. Jenkins fetches the Loki push credentials from SSM
   (`/achievement-util/<env>/loki_username` & `loki_password`, both
   `SecureString`) — the EC2 role can't decrypt SecureStrings, so Jenkins does
   it and passes them in the deploy preamble.
3. `deploy-remote.sh` extracts the bundle, writes `observability/.env`
   (`umask 077`), and runs `docker compose up -d --remove-orphans`.

### Required SSM parameters

| Name | Type | Value |
|---|---|---|
| `/achievement-util/<env>/loki_username` | SecureString | central Loki basic-auth user |
| `/achievement-util/<env>/loki_password` | SecureString | central Loki basic-auth password |

(`<env>` ∈ `dev`, `staging`, `prod`.)

### Central Prometheus scrape targets

Defined in `infra-monitor/prometheus/scrape-configs/auts/<env>-metrics.yml`:

- `18.200.148.61:9100` — node-exporter (host metrics) — job `infra:auts-<env>-metrics`
- `18.200.148.61:9324` — cAdvisor (container metrics) — job `container:auts-<env>-metrics`
- `auts-backend.amalitech-dev.net` — backend app metrics (HTTPS) — job `application:auts-<env>-metrics`

> **Backend metrics** are configured in the **backend repo** — see
> `achievement-utilization-tracking-backend/observability/README.md`. Summary:
> the app exposes Micrometer metrics at `/actuator/prometheus`
> (`micrometer-registry-prometheus` + `management...exposure.include`),
> `SecurityConfig` permits it, the central scrape uses
> `metrics_path: /actuator/prometheus`, and the **frontend host's nginx**
> restricts that path to the central Prometheus IP (`52.48.203.8`) — see the
> backend vhost block in [`ci/scripts/deploy-remote.sh`](../../ci/scripts/deploy-remote.sh).
> Pending a backend + frontend redeploy to take effect.

> **Security-group requirement:** the host SG (`achievement-util-dev-sg-frontend`)
> must allow inbound `9100` and `9324` **from the central Prometheus IP only**
> (not `0.0.0.0/0`). Logs/Grafana ports (`3000`, `3100`, `9090`) for the old
> self-contained stack are no longer needed and should be closed.

---

## 6. Common tasks

**View AUTS logs** — Grafana → “Frontend — Logs & Health” → pick the central
Loki datasource → set time range. Query shape:

```logql
{service="auts", container=~"auts-frontend.*"} |~ `(?i)error`
```

**Check host/container health** — same dashboard, Host System / Container
Metrics sections (pick the Node Exporter / cAdvisor job).

**Ad-hoc query in Explore:**

```logql
{service="auts", env="staging"}                 # all staging logs
{service="auts", container="auts-frontend-dev"}  # one container
```

---

## 7. Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| No logs in Grafana | `.env` missing / wrong creds → Promtail 401 | `docker logs obs-promtail` for `401`; verify SSM `loki_*` params and redeploy |
| Logs but no host metrics | Prometheus can't reach `:9100`/`:9324` | open those ports in the SG to the Prometheus IP; check node-exporter/cadvisor containers are up |
| Backend “Service Up: DOWN” / no app metrics | scrape hits `/metrics` (403); real endpoint is `/actuator/prometheus` (401, needs auth) | fix `metrics_path` + add `basic_auth` in `infra-monitor` scrape config (see §5) |
| Dashboard “No data” | wrong datasource selected | pick the central Loki / Prometheus in the top dropdowns |
| Dashboard shows another project | query not scoped | ensure `service="auts"` is in the selector |

---

## 8. Follow-ups / known gaps

- **Dedicated Loki credential.** The push currently uses the shared central
  `admin` basic-auth. Replace it with an AUTS-specific user
  (`htpasswd -B … auts`) and update the two SSM params.
- **Backend logs + metrics — DONE (pending deploy).** The backend now ships
  logs to the central Loki and exposes `/actuator/prometheus`; see
  `achievement-utilization-tracking-backend/observability/README.md`. Takes
  effect after the next backend + frontend redeploy.
- **Security group.** Confirm `9100`/`9324` are open only to the central
  Prometheus, and the legacy `3000`/`3100`/`9090` rules are removed. (`:3000`
  already revoked this session.)
