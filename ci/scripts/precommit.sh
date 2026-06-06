#!/usr/bin/env bash
# Install pre-commit (preferring a venv) and run all hooks across the repo.
# Falls back to a --user install when python3-venv is missing; PEP 668 systems
# need --break-system-packages for user installs into the system Python.
set -eo pipefail

if python3 -m venv venv 2>/dev/null; then
    . venv/bin/activate
    pip install --upgrade pip --quiet
    pip install pre-commit --quiet
    PRECOMMIT=pre-commit
else
    echo "python3-venv unavailable; using --user install"
    python3 -m pip install --user --break-system-packages --quiet pre-commit
    PRECOMMIT="$(python3 -m site --user-base)/bin/pre-commit"
fi

"$PRECOMMIT" run --all-files --hook-stage pre-commit
