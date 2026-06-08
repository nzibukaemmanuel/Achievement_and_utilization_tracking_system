#!/usr/bin/env bash
# Pre-flight disk reclamation for shared Jenkins agents.
#
# Builds on this agent accumulate Docker layers/images (from the Docker Build &
# Push stage) and package caches across runs. When the volume fills, later
# stages die mid-write with "[Errno 28] No space left on device" — which is what
# took down the Pre-commit Checks stage. Run this first so the agent self-heals
# before any stage writes to disk, and surface free space in the log either way.
#
# Conservative by design: prunes only dangling/unreferenced Docker data and
# stale caches. It does NOT touch tagged images in use, so it is safe to run on
# an agent shared with other jobs.
set -uo pipefail

echo "─── Disk usage before cleanup ───"
df -h . || true

# Docker: dangling images, stopped containers, unused networks, and the build
# cache. `-f` skips the interactive prompt; no `--volumes`/`-a` so we never drop
# tagged images or named volumes another job might depend on.
if command -v docker >/dev/null 2>&1; then
    echo "─── Pruning Docker (dangling layers + build cache) ───"
    docker system prune -f  || true
    docker builder prune -f || true
fi

# Package manager caches — safe to drop, repopulated on demand.
echo "─── Clearing pip/yarn caches ───"
rm -rf "${HOME}/.cache/pip" 2>/dev/null || true
yarn cache clean --all 2>/dev/null || true

echo "─── Disk usage after cleanup ───"
df -h . || true

# Fail fast with an actionable message if the agent is still critically low,
# rather than letting a downstream stage die with an opaque OSError.
AVAIL_KB=$(df -Pk . | awk 'NR==2 {print $4}')
MIN_KB=$((2 * 1024 * 1024))   # require at least 2 GiB free
if [ "${AVAIL_KB:-0}" -lt "$MIN_KB" ]; then
    echo "ERROR: Only $((AVAIL_KB / 1024)) MiB free after cleanup (need >= 2048 MiB)." >&2
    echo "       Agent disk needs manual attention (e.g. 'docker system prune -af --volumes')." >&2
    exit 1
fi

echo "Disk pre-flight OK."
