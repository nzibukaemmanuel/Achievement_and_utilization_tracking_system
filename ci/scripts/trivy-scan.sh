#!/bin/bash
# ──────────────────────────────────────────────────────────────────────────────
# Trivy Vulnerability Scanner
# Performs filesystem (SCA) and container image scans.
# Fails the build (exit 1) if HIGH or CRITICAL vulnerabilities are found.
# ──────────────────────────────────────────────────────────────────────────────

set -e

TYPE=$1    # 'fs' or 'image'
TARGET=$2  # Directory path or Image tag

if [[ -z "$TYPE" || -z "$TARGET" ]]; then
    echo "Error: Missing arguments."
    echo "Usage: $0 <fs|image> <target>"
    exit 1
fi

# Check if trivy is installed locally; otherwise, use Docker.
if command -v trivy >/dev/null 2>&1; then
    TRIVY_BIN="trivy"
else
    echo "Trivy binary not found. Falling back to Docker-based scan..."
    # We mount the current dir to /workspace and the docker socket for image scans.
    TRIVY_BIN="docker run --rm \
        -v /var/run/docker.sock:/var/run/docker.sock \
        -v \$(pwd):/workspace \
        -v \$(pwd)/.trivy-cache:/root/.cache/ \
        aquasec/trivy"
    
    if [[ "$TYPE" == "fs" ]]; then
        TARGET="/workspace/$TARGET"
    fi
fi

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  Trivy Scan: $TYPE -> $TARGET"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# 1. Generate a JSON report for archival/post-processing
$TRIVY_BIN $TYPE --format json --output "trivy-${TYPE}-report.json" "$TARGET" || true

# 2. Run the scan and print to console, exit 1 on HIGH/CRITICAL
echo ""
echo "╔══════════════════════════════════════════════════════════════════════════════╗"
echo "║                      TRIVY VULNERABILITY REPORT                              ║"
echo "╚══════════════════════════════════════════════════════════════════════════════╝"
$TRIVY_BIN $TYPE --severity HIGH,CRITICAL --exit-code 1 "$TARGET"
SCAN_EXIT=$?

if [ $SCAN_EXIT -eq 0 ]; then
    echo "✅ No HIGH or CRITICAL vulnerabilities found."
else
    echo "❌ HIGH or CRITICAL vulnerabilities detected. Please review the report above."
fi

exit $SCAN_EXIT
