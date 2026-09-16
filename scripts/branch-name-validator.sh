#!/bin/bash
# Validates a branch name against this repo's naming convention.
# Invoked by armsBranchNameValidator() with $CHANGE_BRANCH as $1; falls back to the
# checked-out branch when run locally with no argument.
jenkins_branch_name="$1"
local_branch_name="$(git rev-parse --abbrev-ref HEAD)"
branchName=''

if [[ -z "$jenkins_branch_name" ]]; then
  echo "$local_branch_name"
  branchName="$local_branch_name"
else
  echo "$jenkins_branch_name"
  branchName="$jenkins_branch_name"
  if [[ "$branchName" == "develop" || "$branchName" == "testing" || "$branchName" == "staging" || "$branchName" == "production" ]]; then
      exit 0
  fi
fi

valid_branch_regex='^(feat|fix|chore|docs|refactor|test|hotfix|release|build|ci)\/.+$'

message="
        Branch name validation failed.
        Rename your branch to <type>/<description>.
        Types: feat, fix, chore, docs, refactor, test, hotfix, release, build, ci
        Example (feat/achievement-leaderboard, fix/dropdown-a11y, ci/pipeline-tidy)
        "

if [[ ! "$branchName" =~ $valid_branch_regex ]]; then
    echo "$message"
    exit 1
else
    echo 'Branch name is valid'
fi
exit 0
