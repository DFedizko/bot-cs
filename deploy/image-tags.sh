#!/usr/bin/env bash
set -euo pipefail
export LC_ALL=C

readonly API_DOCUMENT=${1:?usage: image-tags.sh <api document>}
readonly RULES=.dockerignore

main() {
    local bot web
    bot=$(bot_content | git hash-object --stdin)
    web=$(web_content | git hash-object --stdin)
    printf 'bot=%s\nweb=%s\n' "$bot" "$web"
}

bot_content() {
    grep -vE '^$|^#|web/' "$RULES" &&
        allowed_paths | grep -v '^web/' | files_of Dockerfile
}

web_content() {
    cat "$RULES" "$API_DOCUMENT" &&
        allowed_paths | grep '^web/' | files_of web/Dockerfile
}

allowed_paths() {
    sed -n 's/^!//p' "$RULES"
}

files_of() {
    xargs git ls-tree -r HEAD -- "$1" | grep -v '\.md$'
}

main
