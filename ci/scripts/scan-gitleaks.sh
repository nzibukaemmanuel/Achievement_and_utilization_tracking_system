#!/usr/bin/env bash
# CI Gitleaks secret scan for the frontend — produces an archivable JSON report.
#
# The repo currently relies on the pre-commit `detect-private-key` hook; this
# stage adds a full Gitleaks sweep of the git history + working tree and emits a
# JSON report for archiving (mirroring gitleaks-report.json). Runs via the
# official Docker image (Docker is already present on the agent for the image
# build), so there is no binary to install.
#
# Report-only: this script ALWAYS exits 0 and redacts secret values, so raw
# secrets are never written to the artifact.
#
# Output:
#   gitleaks-report.json   (repo root, archived by Jenkins)
#
# Env overrides:
#   GITLEAKS_IMAGE  docker image to use  (default: ghcr.io/gitleaks/gitleaks:v8.18.0)

set -uo pipefail

GITLEAKS_IMAGE="${GITLEAKS_IMAGE:-ghcr.io/gitleaks/gitleaks:v8.18.0}"
REPORT_JSON="gitleaks-report.json"
GITLEAKS_CONFIG="ci/gitleaks.toml"

REPO_ROOT="$(git rev-parse --show-toplevel 2>/dev/null || pwd)"
cd "$REPO_ROOT" || { echo "ERROR: cannot cd to repo root" >&2; exit 0; }

if ! command -v docker >/dev/null 2>&1; then
    echo "WARNING: docker not available — skipping Gitleaks scan." >&2
    echo '[]' > "$REPORT_JSON"
    exit 0
fi

echo "» Gitleaks secret scan (image: ${GITLEAKS_IMAGE})"

# detect = scan git history + working tree. --redact hides secret values.
# --exit-code 0 keeps it report-only (enforcement stays with pre-commit).
# --user runs the container as the host user that owns the bind-mounted volume,
#   so gitleaks can write the report to /repo (the image's default user cannot).
# --config allowlists generated Yarn artifacts that trip the aws-access-token rule.
CONFIG_ARGS=()
if [ -f "$GITLEAKS_CONFIG" ]; then
    CONFIG_ARGS=(--config="/repo/${GITLEAKS_CONFIG}")
fi

docker run --rm \
    --user "$(id -u):$(id -g)" \
    -v "${REPO_ROOT}:/repo" \
    "$GITLEAKS_IMAGE" detect \
        --source=/repo \
        --report-format=json \
        --report-path="/repo/${REPORT_JSON}" \
        "${CONFIG_ARGS[@]}" \
        --redact \
        --exit-code=0 \
        --verbose \
    || echo "WARNING: Gitleaks scan failed; report may be incomplete."

if [ ! -s "$REPORT_JSON" ]; then
    echo "[]" > "$REPORT_JSON"
fi

FINDINGS="$(grep -c '"RuleID"' "$REPORT_JSON" 2>/dev/null)" || FINDINGS=0
echo "✓ Gitleaks report: ${REPORT_JSON} (${FINDINGS} potential finding(s))"
exit 0
