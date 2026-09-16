# ──────────────────────────────────────────────────────────────────────────────
# Single-stage production image — serve the pre-built Angular SPA via nginx
#
# The Jenkins pipeline runs the build (armsBuildNodeApplication) and leaves the
# artifact at dist/<app-name>/browser/
# We copy that into nginx instead of recompiling inside the image.
# ──────────────────────────────────────────────────────────────────────────────
FROM nginx:1.27-alpine AS production

ARG VCS_REF=unknown
ARG BUILD_DATE=unknown
LABEL org.opencontainers.image.title="Achievement Utilization Tracking Frontend" \
      org.opencontainers.image.description="Angular SPA served via nginx" \
      org.opencontainers.image.revision="${VCS_REF}" \
      org.opencontainers.image.created="${BUILD_DATE}"

# Static SPA config. No envsubst: the app calls the backend and SSO on absolute
# URLs baked into the bundle at build time, so the pod needs no runtime env.
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Angular 16 outputs to dist/<app>/, Angular 17+ to dist/<app>/browser/.
# Find the directory containing index.html so we don't hardcode the layout.
COPY dist/ /tmp/dist/
RUN set -eux; \
    apk update && apk upgrade --no-cache; \
    # Fix for CVE-2026-6732: libxml2 vulnerability (v2.13.9-r1 is the fixed version).
    # We pull from edge as the fix may not have reached the stable v3.21 yet.
    apk add --no-cache 'libxml2>=2.13.9-r1' --repository=http://dl-cdn.alpinelinux.org/alpine/edge/main; \
    # Fix for CVE-2026-2100 (p11-kit) and CVE-2026-56403..56412 (expat): both
    # fixes have landed in the stable v3.21 repo, so pin the minimum patched
    # versions to fail the build loudly if a future base image regresses.
    apk add --no-cache 'p11-kit>=0.26.2-r0' 'expat>=2.8.2-r0'; \
    # `apk update` leaves a 2.4MB package index in /var/cache/apk. The nginx image's
    # /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh runs `apk manifest nginx`,
    # whose peak RSS goes from 6MB to 43MB when that index is present — enough to be
    # OOMKilled at the 32Mi limit before nginx ever starts. Do not drop this line.
    rm -rf /var/cache/apk/*; \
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
