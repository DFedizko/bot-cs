#!/usr/bin/env bash
set -euo pipefail

readonly BOT_TAG=${1:?usage: plan.sh <bot tag> <web tag> [<deployed commit> <deployed bot tag> <deployed web tag>]}
readonly WEB_TAG=${2:?}
readonly DEPLOYED_COMMIT=${3:-}
readonly DEPLOYED_BOT=${4:-}
readonly DEPLOYED_WEB=${5:-}
readonly COMPOSE_FILE=compose.production.yaml

main() {
    local bot=changed web=changed
    if [[ -n $DEPLOYED_COMMIT ]]; then
        bot=$(compare bot)
        web=$(compare web)
    fi
    write_outputs "$bot" "$web" >>"$GITHUB_OUTPUT"
    write_summary "$bot" "$web" >>"$GITHUB_STEP_SUMMARY"
}

compare() {
    local before after
    before=$(service_hash "$DEPLOYED_COMMIT" "$DEPLOYED_BOT" "$DEPLOYED_WEB" "$1") || return
    after=$(service_hash HEAD "$BOT_TAG" "$WEB_TAG" "$1") || return
    if [[ $before == "$after" ]]; then echo same; else echo changed; fi
}

service_hash() {
    git show "$1:$COMPOSE_FILE" |
        env BOT_TAG="$2" WEB_TAG="$3" docker compose --project-directory . --file - config --hash "$4"
}

write_outputs() {
    if [[ $1$2 == samesame ]]; then echo deploy=false; else echo deploy=true; fi
    if [[ $1 == same ]]; then echo promise=keep-bot; else echo promise=restart-bot; fi
}

write_summary() {
    if [[ $1$2 == samesame ]]; then
        echo "## Nothing to deploy"
        echo "The server already runs what is on main."
        return
    fi
    echo "## Ready to deploy"
    if [[ $1 == same ]]; then echo "The bot will **not** restart."; else echo "**The bot will restart.**"; fi
    echo
    if [[ $2 == same ]]; then echo "The web app stays the same."; else echo "The web app will be replaced."; fi
    echo
    write_commits
}

write_commits() {
    if [[ -z $DEPLOYED_COMMIT ]]; then
        echo "This is the first deploy from GitHub, so everything on main goes."
        return
    fi
    echo "### Commits that go"
    echo
    git log --format='    %h %s' "$DEPLOYED_COMMIT..HEAD"
}

main
