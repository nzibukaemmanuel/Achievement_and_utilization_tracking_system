#!/usr/bin/env bash
# Validate that every commit in a PR follows Conventional Commits.
# Expects env: GIT_USERNAME, GIT_PASSWORD, CHANGE_TARGET
set -eo pipefail

# If credentials and CHANGE_TARGET are available, attempt to fetch the target branch.
# If credentials are not configured or fetch fails, gracefully continue with local git history.
if [ -n "${GIT_USERNAME:-}" ] && [ -n "${GIT_PASSWORD:-}" ] && [ -n "${CHANGE_TARGET:-}" ]; then
    git fetch "https://${GIT_USERNAME}:${GIT_PASSWORD}@github.com/Amali-Tech/achievement-utilization-tracking-frontend.git" \
        "${CHANGE_TARGET}:${CHANGE_TARGET}" --no-tags 2>/dev/null || true
elif [ -n "${CHANGE_TARGET:-}" ]; then
    git fetch origin "${CHANGE_TARGET}:${CHANGE_TARGET}" --no-tags 2>/dev/null || true
fi

if [ -n "${CHANGE_TARGET:-}" ] && git rev-parse --verify "${CHANGE_TARGET}" >/dev/null 2>&1; then
    COMMITS=$(git log --no-merges --pretty=format:"%s" "${CHANGE_TARGET}..HEAD")
elif [ -n "${CHANGE_TARGET:-}" ] && git rev-parse --verify "origin/${CHANGE_TARGET}" >/dev/null 2>&1; then
    COMMITS=$(git log --no-merges --pretty=format:"%s" "origin/${CHANGE_TARGET}..HEAD")
else
    # Fallback: validate recent commits on this branch
    COMMITS=$(git log --no-merges --pretty=format:"%s" -n 20 HEAD)
fi
PATTERN='^(feat|fix|chore|docs|refactor|test|hotfix|release|build|ci|revert|perf|style)(\([a-z0-9-]+\))?(:|/).+$'
REVERT_PATTERN='^Revert ".+"$'

echo "$COMMITS" | while read -r line; do
    if [ -n "$line" ] && ! echo "$line" | grep -qiE "$PATTERN" && ! echo "$line" | grep -qE "$REVERT_PATTERN"; then
        echo "ERROR: Invalid commit message: \"$line\""
        echo "All commits must follow Conventional Commits format (e.g. feat: add login page)."
        exit 1
    fi
done
