#!/usr/bin/env bash
# Executed on the frontend EC2 host by SSM AWS-RunShellScript (runs as root).
# The Jenkinsfile prepends an `export VAR='...'` preamble for each required
# value before sending this script to the host.
#
# Required env vars:
#   OBS_BUNDLE       base64-encoded tarball of the observability/ directory
#   LOKI_USERNAME    basic-auth user for pushing logs to the central Loki
#   LOKI_PASSWORD    basic-auth password for the central Loki
#   BACKEND_HOST     private IP of the backend (nginx reverse-proxy upstream)
#   BACKEND_PORT     backend app port
#   REGISTRY         ECR registry hostname
#   DEPLOY_IMAGE     full image:tag to deploy
#   AWS_REGION       AWS region for ECR login
#   APP_PORT         loopback port the container publishes to (host nginx
#                    upstream — NOT exposed to the public internet)
#   CONTAINER        container name
#   SERVER_NAME      public hostname for the site (e.g. auts-frontend.amalitech-dev.net)
#   CERTBOT_EMAIL    email used for Let's Encrypt account + renewal notices
# Optional env vars:
#   SMOKE_TEST_PORT           loopback port for the pre-promotion smoke test container
#                             (default APP_PORT+10000 — dev/staging share this host, so
#                             deriving from each env's own APP_PORT keeps them collision-free)
#   SMOKE_TEST_MAX_ATTEMPTS   health-check polls before giving up (default 30)
#   SMOKE_TEST_SLEEP_SECONDS  delay in seconds between polls (default 5)
#
# Architecture:
#   Internet ──443──> Host nginx (TLS termination) ──http──> 127.0.0.1:APP_PORT ──> container :8080
#                       │
#                       └── /.well-known/acme-challenge/ → /var/www/certbot
#
# Assumptions:
#   - DNS for $SERVER_NAME resolves directly to this EC2 host's public IP.
#   - The host's security group allows inbound 80/tcp and 443/tcp from 0.0.0.0/0
#     (port 80 is required for the ACME HTTP-01 challenge).
set -euo pipefail

WORKDIR="/home/ec2-user/auts"
WEBROOT="/var/www/certbot"
LE_DIR="/etc/letsencrypt"
# Per-env conf file, keyed off the hostname's first label so each env owns its
# own file on a shared host (dev → auts-frontend.conf, staging →
# auts-frontend-staging.conf). A hardcoded name here let one env's deploy
# overwrite another's vhost.
NGINX_CONF="/etc/nginx/conf.d/${SERVER_NAME%%.*}.conf"
BACKEND_SERVER_NAME="${SERVER_NAME/-frontend/-backend}"
mkdir -p "$WORKDIR" "$WEBROOT"
cd "$WORKDIR"

echo "Updating observability configurations..."
echo "$OBS_BUNDLE" | base64 -d | tar -xzf -

# Promtail ships logs to the central Loki, which is behind basic auth. Write the
# credentials into the env file the compose stack reads (gitignored, never
# baked into the bundle).
umask 077
cat > observability/.env <<EOF
LOKI_USERNAME=${LOKI_USERNAME}
LOKI_PASSWORD=${LOKI_PASSWORD}
EOF
umask 022

if command -v docker-compose >/dev/null 2>&1; then
  COMPOSE="docker-compose"
else
  COMPOSE="docker compose"
fi
$COMPOSE -f observability/docker-compose.yml up -d --remove-orphans

# ── Install host nginx + certbot ─────────────────────────────────────────────
echo "Ensuring host nginx + certbot are installed..."
if command -v dnf >/dev/null 2>&1; then
  dnf install -y nginx certbot cronie
else
  amazon-linux-extras enable epel -y 2>/dev/null || true
  yum install -y epel-release 2>/dev/null || true
  yum install -y nginx certbot cronie
fi
systemctl enable --now nginx
systemctl enable --now crond

# ── Shared catch-all (one default_server across ALL envs on this host) ───────
# Each env writes its own auts-frontend-<env>.conf, but nginx allows only ONE
# default_server per listen port. Keep it in a single env-independent file so a
# second env's deploy doesn't trip "duplicate default server" in `nginx -t`.
cat > /etc/nginx/conf.d/00-default.conf <<'NGINX_DEFAULT'
server {
    listen 80 default_server;
    listen 443 ssl default_server;
    server_name _;
    ssl_reject_handshake on;
    return 444;
}
NGINX_DEFAULT

# ── Phase 1: write minimal HTTP-only host config so certbot can challenge ────
# Each env uses its own hostname and its own conf file, so it can safely own a
# :80 ACME block for its own server_name(s) — no cross-env conflict.
cat > "$NGINX_CONF" <<NGINX_BOOT
server {
    listen 80;
    server_name ${SERVER_NAME} ${BACKEND_SERVER_NAME};

    location /.well-known/acme-challenge/ {
        root ${WEBROOT};
    }

    location / {
        return 404;
    }
}
NGINX_BOOT
nginx -t
systemctl reload nginx

# ── Obtain certs if missing ──────────────────────────────────────────────────
LIVE_DIR="$LE_DIR/live/$SERVER_NAME"
BACKEND_LIVE_DIR="$LE_DIR/live/$BACKEND_SERVER_NAME"

if [ ! -s "$LIVE_DIR/fullchain.pem" ]; then
  echo "Issuing certificate for $SERVER_NAME via certbot --webroot..."
  certbot certonly \
    --webroot -w "$WEBROOT" \
    --non-interactive \
    --agree-tos \
    --email "$CERTBOT_EMAIL" \
    -d "$SERVER_NAME"
else
  echo "Existing certificate found at $LIVE_DIR — skipping initial issuance."
fi

if [ ! -s "$BACKEND_LIVE_DIR/fullchain.pem" ]; then
  echo "Issuing certificate for $BACKEND_SERVER_NAME via certbot --webroot..."
  certbot certonly \
    --webroot -w "$WEBROOT" \
    --non-interactive \
    --agree-tos \
    --email "$CERTBOT_EMAIL" \
    -d "$BACKEND_SERVER_NAME"
else
  echo "Existing certificate found at $BACKEND_LIVE_DIR — skipping initial issuance."
fi

# ── Phase 2: write the per-env HTTPS server blocks ───────────────────────────
# Heredocs are unquoted so shell vars ($SERVER_NAME, $LIVE_DIR, $APP_PORT, …)
# expand; nginx's own vars are escaped \$ to stay literal. The default_server
# catch-all lives in 00-default.conf (written above), not here.
: >"$NGINX_CONF"

# Per-env :80 → HTTPS redirect + ACME challenge path (own hostname, own conf).
cat >>"$NGINX_CONF" <<NGINX_HTTP
# Redirect plain HTTP → HTTPS for frontend, except the ACME challenge path.
server {
    listen 80;
    server_name ${SERVER_NAME};

    location /.well-known/acme-challenge/ {
        root ${WEBROOT};
    }

    location / {
        return 301 https://\$host\$request_uri;
    }
}

# Redirect plain HTTP → HTTPS for backend, except the ACME challenge path.
server {
    listen 80;
    server_name ${BACKEND_SERVER_NAME};

    location /.well-known/acme-challenge/ {
        root ${WEBROOT};
    }

    location / {
        return 301 https://\$host\$request_uri;
    }
}
NGINX_HTTP

# TLS termination + reverse proxy. Both envs answer on 443 — nginx routes by
# hostname (name-based virtual hosting), so dev and staging coexist on one host.
cat >>"$NGINX_CONF" <<NGINX_TLS
# Frontend → SPA container on loopback.
server {
    listen 443 ssl;
    http2 on;
    server_name ${SERVER_NAME};

    ssl_certificate     ${LIVE_DIR}/fullchain.pem;
    ssl_certificate_key ${LIVE_DIR}/privkey.pem;

    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers off;
    ssl_session_cache shared:SSL:10m;
    ssl_session_timeout 1d;
    ssl_session_tickets off;

    # Don't advertise nginx version.
    server_tokens off;

    # ── Security headers ─────────────────────────────────────────────────────
    # 'always' so they're sent on error responses too. CSP here only sets
    # frame-ancestors (clickjacking) to avoid breaking the SPA's resource loads;
    # tighten to a full policy (script-src/style-src/connect-src) once verified.
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-Frame-Options "DENY" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    add_header Content-Security-Policy "frame-ancestors 'none'" always;

    # Reasonable upload cap for an SPA + JSON API.
    client_max_body_size 10m;

    location / {
        proxy_pass http://127.0.0.1:${APP_PORT};
        proxy_http_version 1.1;
        proxy_set_header Host              \$host;
        proxy_set_header X-Real-IP         \$remote_addr;
        proxy_set_header X-Forwarded-For   \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_read_timeout 60s;
        proxy_connect_timeout 5s;
    }
}

# Backend → backend container directly.
server {
    listen 443 ssl;
    http2 on;
    server_name ${BACKEND_SERVER_NAME};

    ssl_certificate     ${BACKEND_LIVE_DIR}/fullchain.pem;
    ssl_certificate_key ${BACKEND_LIVE_DIR}/privkey.pem;

    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers off;
    ssl_session_cache shared:SSL:10m;
    ssl_session_timeout 1d;
    ssl_session_tickets off;

    # Don't advertise nginx version.
    server_tokens off;

    # ── Security headers ─────────────────────────────────────────────────────
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-Frame-Options "DENY" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;

    # Reasonable upload cap for API requests.
    client_max_body_size 10m;

    # Prometheus metrics endpoint — exposed (permitAll in the app) but reachable
    # only from the central monitoring host. Everyone else gets 403.
    location = /actuator/prometheus {
        allow 52.48.203.8;
        deny all;
        proxy_pass http://${BACKEND_HOST}:${BACKEND_PORT}/actuator/prometheus;
        proxy_http_version 1.1;
        proxy_set_header Host              \$host;
        proxy_set_header X-Real-IP         \$remote_addr;
        proxy_set_header X-Forwarded-For   \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }

    location / {
        proxy_pass http://${BACKEND_HOST}:${BACKEND_PORT}/;
        proxy_http_version 1.1;
        proxy_set_header Host              \$host;
        proxy_set_header X-Real-IP         \$remote_addr;
        proxy_set_header X-Forwarded-For   \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_read_timeout 60s;
        proxy_connect_timeout 5s;
    }
}
NGINX_TLS
nginx -t
systemctl reload nginx

# ── Renewal cron (webroot, runs through the live nginx) ──────────────────────
CRON_MARKER="certbot renew --webroot -w $WEBROOT"
CRON_LINE="0 3 * * * /usr/bin/certbot renew --webroot -w $WEBROOT --quiet --deploy-hook 'systemctl reload nginx'"
if ! crontab -l 2>/dev/null | grep -Fq "$CRON_MARKER"; then
  echo "Installing certbot renewal cron entry..."
  (crontab -l 2>/dev/null || true; echo "$CRON_LINE") | crontab -
fi

# ── Application container (bound to loopback so it's only reachable via host nginx) ──
echo "Deploying application container..."
aws ecr get-login-password --region "$AWS_REGION" \
  | docker login --username AWS --password-stdin "$REGISTRY"

docker pull "$DEPLOY_IMAGE"

# ── Pre-promotion smoke test ──────────────────────────────────────────────
# Boot the freshly-pulled image as a throwaway container on a private
# loopback port BEFORE touching the running production container. A broken
# image (bad build, corrupt nginx config template, crash on boot) fails here
# and never reaches production — the currently-running container is left
# completely untouched.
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

echo "Smoke test: polling http://127.0.0.1:${SMOKE_PORT}/health (max ${SMOKE_MAX_ATTEMPTS} x ${SMOKE_SLEEP_SECONDS}s)..."
attempt=0
healthy=false
status="000"
while [ "$attempt" -lt "$SMOKE_MAX_ATTEMPTS" ]; do
  attempt=$((attempt + 1))
  status="$(curl -s -o /dev/null -w '%{http_code}' -m 5 "http://127.0.0.1:${SMOKE_PORT}/health" || echo "000")"
  if [ "$status" = "200" ]; then
    echo "Smoke test passed on attempt ${attempt}/${SMOKE_MAX_ATTEMPTS}."
    healthy=true
    break
  fi
  echo "Smoke test attempt ${attempt}/${SMOKE_MAX_ATTEMPTS}: not healthy yet (HTTP ${status}). Retrying in ${SMOKE_SLEEP_SECONDS}s..."
  sleep "$SMOKE_SLEEP_SECONDS"
done

if [ "$healthy" != true ]; then
  container_status="$(docker inspect --format='{{.State.Status}}' "$SMOKE_CONTAINER" 2>/dev/null || echo 'unknown')"
  exit_code="$(docker inspect --format='{{.State.ExitCode}}' "$SMOKE_CONTAINER" 2>/dev/null || echo 'unknown')"
  echo ""
  echo "################################################################################"
  echo "#                    PRE-PROMOTION SMOKE TEST FAILED                          #"
  echo "################################################################################"
  echo " Image        : ${DEPLOY_IMAGE}"
  echo " Attempts     : ${attempt}/${SMOKE_MAX_ATTEMPTS}"
  echo " Last HTTP    : ${status}"
  echo " Container    : ${container_status} (exit code: ${exit_code})"
  echo " Production was NOT touched. Full container logs follow:"
  echo "################################################################################"
  docker logs "$SMOKE_CONTAINER" || true
  echo "################################################################################"
  docker rm -f "$SMOKE_CONTAINER" 2>/dev/null || true
  exit 1
fi
docker rm -f "$SMOKE_CONTAINER" 2>/dev/null || true

docker rm -f "$CONTAINER" 2>/dev/null || true
docker run -d --name "$CONTAINER" --restart unless-stopped \
  -e BACKEND_HOST="$BACKEND_HOST" \
  -e BACKEND_PORT="$BACKEND_PORT" \
  -e BACKEND_SERVER_NAME="$BACKEND_SERVER_NAME" \
  -p 127.0.0.1:"${APP_PORT}":8080 \
  "$DEPLOY_IMAGE"

docker image prune -f
