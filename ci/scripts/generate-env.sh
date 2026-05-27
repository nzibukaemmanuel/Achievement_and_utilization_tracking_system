#!/usr/bin/env bash
# Generate the (gitignored) Angular development environment file.
#
# src/environments/environment.ts is not committed — `ng test`, `ng serve`,
# and the default build read it via @environments/environment, while the
# production build replaces it with environment.prod.ts (angular.json
# fileReplacements). This script writes the dev file so CI (and local dev)
# can resolve the module.
#
# Override values via env vars; defaults target the dev backend:
#   SSO_BASE_URL   default https://amalitech-sso.amalitech-dev.net
#   GRAPHQL_URL    default https://auts-backend.amalitech-dev.net/graphql
#
# Runs from anywhere — Jenkins invokes it from the workspace root, while the
# yarn scripts invoke it from achievement-tracker/.
set -eo pipefail

# Resolve the repo root from this script's own location (ci/scripts/) so the
# output path is correct regardless of the caller's working directory.
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"

ENV_DIR="${REPO_ROOT}/achievement-tracker/src/environments"
ENV_FILE="${ENV_DIR}/environment.ts"

SSO_BASE_URL="${SSO_BASE_URL:-https://amalitech-sso.amalitech-dev.net}"
GRAPHQL_URL="${GRAPHQL_URL:-https://auts-backend.amalitech-dev.net/graphql}"

mkdir -p "$ENV_DIR"

# Don't clobber a developer's locally-customised file. CI always runs on a
# clean checkout (no file), so it regenerates every build regardless.
if [ -f "$ENV_FILE" ]; then
  echo "Environment file already present at ${ENV_FILE} — leaving it untouched."
  echo "Delete it (or set SSO_BASE_URL / GRAPHQL_URL and re-run) to regenerate."
  exit 0
fi

cat > "$ENV_FILE" <<EOF
export const environment = {
  ssoBaseUrl: '${SSO_BASE_URL}',
  graphqlUrl: '${GRAPHQL_URL}',
};
EOF

echo "Generated ${ENV_FILE}:"
cat "$ENV_FILE"
