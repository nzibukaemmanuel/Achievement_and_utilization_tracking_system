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
# Run from the repo root: bash ci/scripts/generate-env.sh
set -eo pipefail

ENV_DIR="achievement-tracker/src/environments"
ENV_FILE="${ENV_DIR}/environment.ts"

SSO_BASE_URL="${SSO_BASE_URL:-https://amalitech-sso.amalitech-dev.net}"
GRAPHQL_URL="${GRAPHQL_URL:-https://auts-backend.amalitech-dev.net/graphql}"

mkdir -p "$ENV_DIR"
cat > "$ENV_FILE" <<EOF
export const environment = {
  ssoBaseUrl: '${SSO_BASE_URL}',
  graphqlUrl: '${GRAPHQL_URL}',
};
EOF

echo "Generated ${ENV_FILE}:"
cat "$ENV_FILE"
