# ──────────────────────────────────────────────────────────────────────────────
# Stage 1 — BUILD
# Compile the Angular application for production
# ──────────────────────────────────────────────────────────────────────────────
FROM node:20-alpine AS build

# Build-time metadata labels
ARG VCS_REF=unknown
ARG BUILD_DATE=unknown

WORKDIR /app

# Install dependencies first (separate layer — cached unless package*.json changes)
COPY package.json package-lock.json ./
RUN npm ci --prefer-offline

# Copy the rest of the source
COPY . .

# Compile Angular application for production
RUN npx ng build --configuration production

# ──────────────────────────────────────────────────────────────────────────────
# Stage 2 — PRODUCTION IMAGE
# Serve the compiled static files with nginx
# ──────────────────────────────────────────────────────────────────────────────
FROM nginx:1.27-alpine AS production

# OCI standard labels
ARG VCS_REF=unknown
ARG BUILD_DATE=unknown
LABEL org.opencontainers.image.title="Achievement Utilization Tracking Frontend" \
      org.opencontainers.image.description="Angular SPA served via nginx" \
      org.opencontainers.image.revision="${VCS_REF}" \
      org.opencontainers.image.created="${BUILD_DATE}"

# SPA + reverse-proxy config. The official nginx image's entrypoint runs
# envsubst on /etc/nginx/templates/*.template at startup, rendering them to
# /etc/nginx/conf.d/. NGINX_ENVSUBST_FILTER restricts substitution to our
# BACKEND_* env vars so nginx's own $variables (e.g. $host, $uri) are left
# alone.
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
ENV NGINX_ENVSUBST_FILTER="^BACKEND_"

# Copy Angular build output from Stage 1.
# Angular 16 outputs to:  dist/<app-name>/
# Angular 17+ outputs to: dist/<app-name>/browser/
# The script below locates index.html and copies from that directory,
# so it works with both structures without hardcoding the app name.
RUN mkdir -p /usr/share/nginx/html
COPY --from=build /app/dist/ /tmp/dist/
RUN set -eux; \
    OUTPUT_DIR=$(find /tmp/dist -name "index.html" -type f | head -1 | xargs dirname); \
    echo "Angular output located at: $OUTPUT_DIR"; \
    cp -r "$OUTPUT_DIR"/. /usr/share/nginx/html/; \
    rm -rf /tmp/dist; \
    # Ensure nginx can read the files and run as non-root
    chown -R nginx:nginx /usr/share/nginx/html /var/cache/nginx /var/log/nginx /etc/nginx/conf.d; \
    touch /var/run/nginx.pid; \
    chown nginx:nginx /var/run/nginx.pid; \
    chmod -R 755 /usr/share/nginx/html

EXPOSE 8080

USER nginx

# Container-level health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=15s --retries=3 \
    CMD wget --quiet --tries=1 --spider http://localhost:8080/health || exit 1

CMD ["nginx", "-g", "daemon off;"]
