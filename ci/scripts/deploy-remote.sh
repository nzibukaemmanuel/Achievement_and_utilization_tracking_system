#!/usr/bin/env bash
# Executed on the frontend EC2 host by SSM AWS-RunShellScript (runs as root).
# The Jenkinsfile prepends an `export VAR='...'` preamble for each required
# value before sending this script to the host.
#
# Required env vars:
#   OBS_BUNDLE       base64-encoded tarball of the observability/ directory
#   BACKEND_HOST     private IP of the backend (substituted into prometheus.yml)
#   BACKEND_PORT     backend app port
#   REGISTRY         ECR registry hostname
#   DEPLOY_IMAGE     full image:tag to deploy
#   AWS_REGION       AWS region for ECR login
#   APP_PORT         loopback port the container publishes to (host nginx
#                    upstream — NOT exposed to the public internet)
#   CONTAINER        container name
#   SERVER_NAME      public hostname for the site (e.g. auts-frontend.amalitech-dev.net)
#   CERTBOT_EMAIL    email used for Let's Encrypt account + renewal notices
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

# Inject real backend IP into Prometheus config
sed -i "s/BACKEND_IP/${BACKEND_HOST}/g" observability/prometheus/prometheus.yml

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
#
# A pre-refactor monolithic conf on a shared host may already own a
# default_server (e.g. a dev deploy still on the old script). nginx allows only
# one per port, so only install our shared catch-all when nothing else provides
# one — and remove a stale copy if a legacy conf does. This keeps a second env's
# deploy from tripping "duplicate default server", without touching the other
# env's config. Self-heals once every env is on this script.
if grep -rqs 'default_server' /etc/nginx/conf.d/ --include='*.conf' --exclude='00-default.conf'; then
  echo "An existing conf already owns default_server — skipping shared catch-all."
  rm -f /etc/nginx/conf.d/00-default.conf
else
  cat > /etc/nginx/conf.d/00-default.conf <<'NGINX_DEFAULT'
server {
    listen 80 default_server;
    listen 443 ssl default_server;
    server_name _;
    ssl_reject_handshake on;
    return 444;
}
NGINX_DEFAULT
fi

# ── Phase 1: write minimal HTTP-only host config so certbot can challenge ────
# We must have an nginx server listening on :80 for $SERVER_NAME and $BACKEND_SERVER_NAME
# that serves the ACME webroot before we can issue (or renew) the cert.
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

BACKEND_LIVE_DIR="$LE_DIR/live/$BACKEND_SERVER_NAME"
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

# ── Phase 2: write full HTTPS host config (TLS + reverse proxy to container) ─
# Heredoc is unquoted so $SERVER_NAME / $LIVE_DIR / $WEBROOT / $APP_PORT expand
# from the shell. nginx's own variables are escaped with \$ so they end up
# literal in the file.
cat > "$NGINX_CONF" <<NGINX_FULL
# NOTE: the direct-IP / unknown-Host catch-all (default_server) lives in the
# shared 00-default.conf, NOT here — a per-env catch-all would create a
# duplicate default_server on a host shared by multiple envs.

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

# TLS termination + reverse proxy to the SPA container on loopback.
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

# TLS termination + reverse proxy to the backend container directly!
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

    # Reasonable upload cap for API requests.
    client_max_body_size 10m;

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
NGINX_FULL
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
docker rm -f "$CONTAINER" 2>/dev/null || true
docker run -d --name "$CONTAINER" --restart unless-stopped \
  -e BACKEND_HOST="$BACKEND_HOST" \
  -e BACKEND_PORT="$BACKEND_PORT" \
  -e BACKEND_SERVER_NAME="$BACKEND_SERVER_NAME" \
  -p 127.0.0.1:"${APP_PORT}":8080 \
  "$DEPLOY_IMAGE"

docker image prune -f
