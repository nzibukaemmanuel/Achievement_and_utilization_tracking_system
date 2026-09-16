#!/bin/bash

cd "$(dirname "$0")/.." || exit 1

# armsNodeLintChecker(useNpmToken: true) exports NPM_TOKEN around this script, which
# .yarnrc.yml needs to resolve the private @amalitechnpm scope.
HUSKY=0 yarn install --immutable

yarn lint

if [ $? -eq 0 ]; then
  echo "All lint checks passed successfully."
else
  echo "Lint checks failed. Please fix the issues before committing your changes."
  exit 1
fi
