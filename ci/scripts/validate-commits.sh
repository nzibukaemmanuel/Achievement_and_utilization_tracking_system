#!/usr/bin/env bash
# Validate that every commit in a PR follows Conventional Commits.
# Expects env: GIT_USERNAME, GIT_PASSWORD, CHANGE_TARGET
set -eo pipefail

git fetch "https://${GIT_USERNAME}:${GIT_PASSWORD}@github.com/Amali-Tech/achievement-utilization-tracking-frontend.git" \
    "${CHANGE_TARGET}:${CHANGE_TARGET}" --no-tags

COMMITS=$(git log --no-merges --pretty=format:"%s" "${CHANGE_TARGET}..HEAD")
PATTERN='^(feat|fix|chore|docs|refactor|test|hotfix|release|build|ci|revert|perf|style)(\([a-z0-9-]+\))?(:|/).+$'
REVERT_PATTERN='^Revert ".+"$'

echo "$COMMITS" | while read -r line; do
    if [ -n "$line" ] && ! echo "$line" | grep -qiE "$PATTERN" && ! echo "$line" | grep -qE "$REVERT_PATTERN"; then
        echo "ERROR: Invalid commit message: \"$line\""
        echo "All commits must follow Conventional Commits format (e.g. feat: add login page)."
        exit 1
    fi
done
