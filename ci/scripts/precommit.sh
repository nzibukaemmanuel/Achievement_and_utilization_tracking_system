#!/usr/bin/env bash
# Install pre-commit (preferring a venv) and run all hooks across the repo.
# Falls back to a --user install when python3-venv is missing; PEP 668 systems
# need --break-system-packages for user installs into the system Python.
set -eo pipefail

# --no-cache-dir avoids writing pip's wheel cache to disk — agents are often
# tight on space and the cache buys nothing in a clean, single-shot CI install.
if python3 -m venv venv 2>/dev/null; then
    . venv/bin/activate
    pip install --upgrade pip --quiet --no-cache-dir
    pip install pre-commit --quiet --no-cache-dir
    PRECOMMIT=pre-commit
else
    echo "python3-venv unavailable; using --user install"
    python3 -m pip install --user --break-system-packages --quiet --no-cache-dir pre-commit
    PRECOMMIT="$(python3 -m site --user-base)/bin/pre-commit"
fi

"$PRECOMMIT" run --all-files --hook-stage pre-commit
