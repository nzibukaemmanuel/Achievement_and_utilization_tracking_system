# TLS / SSL setup

> **Superseded for the ARMS migration.** This describes the legacy EC2 deployment
> (docker on a single host, host-level nginx + certbot TLS). The current target is
> EKS behind NGINX Gateway Fabric, with TLS terminated at the NLB by an ACM
> certificate — see [`docs/arms-eks.md`](arms-eks.md).

The frontend is fronted by a **host-level nginx reverse proxy** on the EC2
instance. The host nginx terminates TLS with a Let's Encrypt certificate and
forwards plain HTTP to the SPA container, which is bound to `127.0.0.1` only.

```
Internet ──443──> Host nginx (TLS termination) ──http──> 127.0.0.1:$APP_PORT ──> container :8080
                      │
                      └── /.well-known/acme-challenge/ → /var/www/certbot
```

The container is not directly reachable from the public internet — every
request goes through the host nginx, which is the right shape for adding
filtering, rate limits, or per-path rules later.

## Required SSM parameters

For each environment (`develop`, `staging`, `main`), the Jenkins pipeline
reads two new parameters in addition to the existing ones:

| Parameter | Example value | Notes |
| --- | --- | --- |
| `/<project>/<env>/frontend_server_name` | `auts-frontend.amalitech-dev.net` | Public hostname; used as `server_name` in host nginx and as the cert subject. |
| `/<project>/<env>/frontend_certbot_email` | `devops@amalitech.org` | Account email registered with Let's Encrypt; receives expiry warnings. |

Create them with:

```sh
aws ssm put-parameter --name /<project>/<env>/frontend_server_name \
  --value 'auts-frontend.amalitech-dev.net' --type String

aws ssm put-parameter --name /<project>/<env>/frontend_certbot_email \
  --value 'devops@amalitech.org' --type String
```

## Host requirements

- DNS `A` record for `frontend_server_name` resolves to the host's public IP.
- Security group allows inbound `80/tcp` and `443/tcp` from `0.0.0.0/0`
  (port 80 is required for the ACME HTTP-01 challenge — even if the app
   only serves traffic on 443).
- The host has internet egress to `acme-v02.api.letsencrypt.org`.

If the site is fronted by an ALB or CloudFront that terminates TLS, this setup
is the wrong shape — use ACM on the load balancer instead.

## How `deploy-remote.sh` brings the host up

The deploy script is idempotent and safe to re-run. On each deploy:

1. Installs `nginx` and `certbot` from the system package manager if not
   already present (AL2 via EPEL, AL2023 via the main repos).
2. Writes a minimal HTTP-only site config to `/etc/nginx/conf.d/auts-frontend.conf`
   that serves `/.well-known/acme-challenge/` — this is the bootstrap config
   needed before the cert exists.
3. If `/etc/letsencrypt/live/$SERVER_NAME/fullchain.pem` is missing, runs
   `certbot certonly --webroot -w /var/www/certbot` to issue the cert.
4. Replaces the site config with the full version (HTTP→HTTPS redirect plus
   the HTTPS server with TLS + `proxy_pass http://127.0.0.1:$APP_PORT`) and
   reloads nginx.
5. Installs a daily cron at 03:00 host time that runs
   `certbot renew --webroot -w /var/www/certbot` with
   `--deploy-hook 'systemctl reload nginx'`. Renewals happen without downtime
   because the live nginx serves the challenge path.
6. Pulls and starts the application container, publishing it as
   `127.0.0.1:$APP_PORT:8080` so it's only reachable via the host nginx.

## Local container behaviour (unchanged)

`nginx.conf.template` in this repo configures the **container's** nginx and
has not been changed for SSL — it still listens on plain HTTP `8080` and
handles the SPA, `/api/` reverse proxy to the backend, security headers,
caching, and `/health`. The container is a pure HTTP backend now; everything
TLS-related lives on the host.
