#!/usr/bin/env bash
# Production Angular build + artefact-size report.
# Browser hits /api on the same origin; nginx proxies to the private-subnet
# backend, so no backend IP is baked into the bundle.
set -eo pipefail

cd "$(dirname "$0")/../../achievement-tracker"

export VITE_API_URL=/api

# yarn (pinned via corepack) instead of npx — some Jenkins agents have a broken
# npm that errors with "Class extends value undefined is not a constructor".
yarn ng build --configuration production

echo "Build completed using API: $VITE_API_URL"
echo ""
echo "=== Artefact sizes ==="
du -sh dist/
find dist/ -name "*.js"  ! -name "*.map" -exec du -sh {} \; | sort -rh | head -15
find dist/ -name "*.css"                 -exec du -sh {} \; | sort -rh | head -5
