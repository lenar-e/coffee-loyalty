#!/bin/sh
# Runs gitleaks from PATH, or in Docker when it is not installed.
set -eu
root=$(git rev-parse --show-toplevel)
cd "$root"

if command -v gitleaks >/dev/null 2>&1; then
  exec gitleaks "$@"
fi

if ! docker info >/dev/null 2>&1; then
  echo "Secret check needs gitleaks (brew install gitleaks) or running Docker." >&2
  exit 1
fi

# In a git worktree the repository data is outside the working folder, so mount both.
git_dir=$(cd "$(git rev-parse --git-common-dir)" && pwd)
exec docker run --rm --network none \
  -v "$root:$root:ro" -v "$git_dir:$git_dir:ro" -w "$root" \
  -e GIT_INDEX_FILE \
  -e GIT_CONFIG_COUNT=1 -e GIT_CONFIG_KEY_0=safe.directory -e "GIT_CONFIG_VALUE_0=*" \
  ghcr.io/gitleaks/gitleaks:v8.30.1 "$@"
