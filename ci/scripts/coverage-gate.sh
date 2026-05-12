#!/usr/bin/env bash
# Parse lcov.info and fail if line coverage is below COVERAGE_THRESHOLD.
set -eo pipefail

cd "$(dirname "$0")/../../achievement-tracker"

LCOV=$(find coverage -name "lcov.info" 2>/dev/null | head -1)
if [ -z "$LCOV" ]; then
    echo "ERROR: No lcov.info found — coverage was not generated."
    exit 1
fi

TOTAL=$(grep -E "^LF:" "$LCOV" | awk -F: '{s+=$2} END {print s+0}')
HIT=$(grep   -E "^LH:" "$LCOV" | awk -F: '{s+=$2} END {print s+0}')

if [ "$TOTAL" -eq 0 ]; then
    echo "ERROR: Zero coverable lines found."
    exit 1
fi

PCT=$(echo "scale=2; $HIT * 100 / $TOTAL" | bc)
echo "Line coverage: ${PCT}%  (minimum: ${COVERAGE_THRESHOLD}%)"

if [ "$(echo "$PCT < ${COVERAGE_THRESHOLD}" | bc -l)" -eq 1 ]; then
    echo "FAIL: ${PCT}% is below the required ${COVERAGE_THRESHOLD}%."
    exit 1
fi
echo "PASS: Coverage meets threshold."
