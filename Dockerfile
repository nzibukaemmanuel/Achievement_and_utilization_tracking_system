# ──────────────────────────────────────────────────────────────────────────────
# Single-stage production image — serve the pre-built Angular SPA via nginx
#
# The Jenkins pipeline runs `yarn ng build --configuration production` in the
# Production Build stage and leaves the artefact at
#   achievement-tracker/dist/<app-name>/browser/
# We copy that into nginx instead of recompiling inside the image.
# ──────────────────────────────────────────────────────────────────────────────
FROM nginx:1.27-alpine AS production

ARG VCS_REF=unknown
ARG BUILD_DATE=unknown
LABEL org.opencontainers.image.title="Achievement Utilization Tracking Frontend" \
      org.opencontainers.image.description="Angular SPA served via nginx" \
      org.opencontainers.image.revision="${VCS_REF}" \
      org.opencontainers.image.created="${BUILD_DATE}"

# SPA + reverse-proxy config. nginx's entrypoint runs envsubst on
# /etc/nginx/templates/*.template at startup. NGINX_ENVSUBST_FILTER limits
# substitution to BACKEND_* vars so nginx's own $variables stay literal.
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
ENV NGINX_ENVSUBST_FILTER="^BACKEND_"

# Angular 16 outputs to dist/<app>/, Angular 17+ to dist/<app>/browser/.
# Find the directory containing index.html so we don't hardcode the layout.
COPY achievement-tracker/dist/ /tmp/dist/
RUN set -eux; \
    apk update && apk upgrade --no-cache; \
    # Fix for CVE-2026-6732: libxml2 vulnerability (v2.13.9-r1 is the fixed version).
    # We pull from edge as the fix may not have reached the stable v3.21 yet.
    apk add --no-cache 'libxml2>=2.13.9-r1' --repository=http://dl-cdn.alpinelinux.org/alpine/edge/main; \
    # Fix for CVE-2026-2100 (p11-kit) and CVE-2026-56403..56412 (expat): both
    # fixes have landed in the stable v3.21 repo, so pin the minimum patched
    # versions to fail the build loudly if a future base image regresses.
    apk add --no-cache 'p11-kit>=0.26.2-r0' 'expat>=2.8.2-r0'; \
    OUTPUT_DIR=$(find /tmp/dist -name "index.html" -type f | head -1 | xargs dirname); \
    echo "Angular output located at: $OUTPUT_DIR"; \
    mkdir -p /usr/share/nginx/html; \
    cp -r "$OUTPUT_DIR"/. /usr/share/nginx/html/; \
    rm -rf /tmp/dist; \
    chown -R nginx:nginx /usr/share/nginx/html /var/cache/nginx /var/log/nginx /etc/nginx/conf.d; \
    touch /var/run/nginx.pid; \
    chown nginx:nginx /var/run/nginx.pid; \
    chmod -R 755 /usr/share/nginx/html

EXPOSE 8080

USER nginx

HEALTHCHECK --interval=30s --timeout=10s --start-period=15s --retries=3 \
    CMD wget --quiet --tries=1 --spider http://localhost:8080/health || exit 1

CMD ["nginx", "-g", "daemon off;"]
