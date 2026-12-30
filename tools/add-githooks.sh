#!/usr/bin/env bash
set -e

# Get directory of this file.
SCRIPT_DIR=$( cd -- "$( dirname -- "${BASH_SOURCE[0]}" )" &> /dev/null && pwd )

cd "$SCRIPT_DIR/../"

# Ask git for the hooks directory: in a linked worktree .git is a file, and
# the hooks live in the common git directory.
if ! HOOKS_DIR=$(git rev-parse --git-path hooks 2>/dev/null) ; then
    echo "This is not a git repository: $(pwd)"
    exit 1
fi
mkdir -p "$HOOKS_DIR"

useGithookTemplate() {
    hook="$1"
    githook="$HOOKS_DIR/$hook"
    if [ -f "$githook" ] ; then
        echo "$githook already exists. Please maintain manually."
    else
        cp "./tools/githook-templates/$hook" "$githook"
        chmod 755 "$githook"
        echo "Created $githook from template."
    fi
}

useGithookTemplate "pre-commit"
useGithookTemplate "commit-msg"
