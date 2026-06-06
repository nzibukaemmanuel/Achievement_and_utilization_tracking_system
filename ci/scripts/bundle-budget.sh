#!/usr/bin/env bash
# Mirrors the Angular CLI budget: 500 kB warning, 1 MB hard limit on main*.js.
set -eo pipefail

cd "$(dirname "$0")/../../achievement-tracker"

WARN=512000
HARD=1048576
FAIL=0

for JS in $(find dist/ -name "main*.js" ! -name "*.map" 2>/dev/null); do
    SIZE=$(stat -f%z "$JS" 2>/dev/null || stat -c%s "$JS")
    echo "$(basename "$JS")  →  ${SIZE} bytes"
    if   [ "$SIZE" -gt "$HARD" ]; then
        echo "  ERROR: exceeds 1 MB hard limit"
        FAIL=1
    elif [ "$SIZE" -gt "$WARN" ]; then
        echo "  WARN:  exceeds 500 kB — consider lazy-loading"
    else
        echo "  OK"
    fi
done

exit $FAIL
