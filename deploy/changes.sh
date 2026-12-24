#!/usr/bin/env bash
set -euo pipefail

readonly BASE=${1:?usage: changes.sh <base commit> <old api document> <new api document>}
readonly OLD_DOCUMENT=$2
readonly NEW_DOCUMENT=$3
readonly DOCS='\.md$|^\.github/assets/|^\.claude/|^\.cursor/|^(frs-and-nfrs\.txt|skills-lock\.json|\.mcp\.json)$'
readonly WEB='^web/|^\.dockerignore$|^\.github/'

changed=$(git diff --name-only --no-renames "$BASE" HEAD)
files=$(grep -vE "$DOCS" <<<"$changed" || true)

main() {
    echo "bot=$(answer bot_changed)"
    echo "web=$(answer web_changed)"
}

answer() {
    if "$1"; then echo true; else echo false; fi
}

bot_changed() {
    grep -qvE '^$|^web/' <<<"$files"
}

web_changed() {
    grep -qE "$WEB" <<<"$files" || ! cmp -s "$OLD_DOCUMENT" "$NEW_DOCUMENT"
}

main
