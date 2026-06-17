#!/usr/bin/env bash
# Generate an ESLint JSON report for archiving — report-only.
#
# The ESLint *gate* still runs in the Code Quality stage (`yarn lint`); this
# script only captures the same lint run as a machine-readable artifact so it
# can be downloaded from the build. It NEVER fails the build: a lint error is
# already surfaced by the gate, and the JSON formatter writes its output even
# when ESLint exits non-zero.
#
# Output:
#   eslint-report.json   (repo root, archived by Jenkins)

set -uo pipefail

APP_DIR="achievement-tracker"
OUT="eslint-report.json"

if [ ! -f "${APP_DIR}/angular.json" ]; then
    echo "WARNING: ${APP_DIR}/angular.json not found — skipping ESLint report."
    echo "[]" > "$OUT"
    exit 0
fi

echo "» Generating ESLint JSON report..."

# ng lint with the json formatter prints the report to stdout; redirect it to a
# file at the repo root. Builder progress/log noise goes to stderr (discarded).
# `|| true` keeps this report-only even when ESLint reports errors (exit 1).
( cd "$APP_DIR" && yarn ng lint --format=json 2>/dev/null ) > "$OUT" || true

# Guarantee a well-formed artifact: if the output isn't valid JSON (empty,
# builder error, etc.), replace it with an empty array.
if ! node -e "JSON.parse(require('fs').readFileSync(process.argv[1],'utf8'))" "$OUT" 2>/dev/null; then
    echo "WARNING: ESLint report was empty or invalid JSON; writing []."
    echo "[]" > "$OUT"
fi

echo "✓ ESLint report: ${OUT}"
exit 0
