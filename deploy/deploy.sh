#!/usr/bin/env bash
set -euo pipefail
export LC_ALL=C

readonly REQUEST='^deploy ([0-9a-f]{40}) ([0-9a-f]{40}) ([0-9a-f]{40}) (keep-bot|restart-bot)$'
readonly COMPOSE_FILE=compose.production.yaml
readonly IMAGE_PREFIX=ghcr.io/dfedizko/bot-cs
readonly WEB_URL=http://127.0.0.1:8080/
readonly MAIN=refs/remotes/origin/main
readonly CURRENT_ENV=.env
readonly NEXT_ENV=.env.next
readonly LOG_FILE=deploy.log
readonly HEALTH_SECONDS=180
readonly SHOWN_LOG_LINES=20

main() {
    cd -- "${1:?usage: deploy.sh <folder of bot-cs>}"
    [[ "${SSH_ORIGINAL_COMMAND:-}" =~ $REQUEST ]] ||
        refuse "expected 'deploy <commit> <bot tag> <web tag> <keep-bot|restart-bot>'"
    exec 9<.
    flock --nonblock 9 || refuse "another deploy is running"
    trap '' HUP
    deploy "${BASH_REMATCH[@]:1}" >"$LOG_FILE" 2>&1 </dev/null &
    local status=0
    wait "$!" || status=$?
    sed "s/.*bot\.env.*/Docker can't read bot.env. The reason is in $LOG_FILE, on the server./" "$LOG_FILE"
    exit "$status"
}

refuse() {
    echo "Refused: $1. Nothing changed."
    exit 1
}

deploy() {
    local commit=$1 bot_tag=$2 web_tag=$3 promise=$4
    local deployed old_bot new_bot old_web new_web
    local services=()

    git fetch --quiet origin "+refs/heads/main:$MAIN"
    git merge-base --is-ancestor "$commit" "$MAIN" || refuse "$commit is not in main"
    deployed=$(git rev-parse --verify --quiet "$(env_value DEPLOYED_COMMIT)^{commit}") ||
        refuse "$CURRENT_ENV doesn't say which commit is deployed"
    git merge-base --is-ancestor "$deployed" "$commit" || refuse "$commit is older than $deployed, the deployed one"

    write_next_env "$commit" "$bot_tag" "$web_tag"
    old_bot=$(service_hash "$CURRENT_ENV" "$deployed" bot)
    new_bot=$(service_hash "$NEXT_ENV" "$commit" bot)
    old_web=$(service_hash "$CURRENT_ENV" "$deployed" web)
    new_web=$(service_hash "$NEXT_ENV" "$commit" web)
    [[ $old_bot == "$new_bot" ]] || services+=(bot)
    [[ $old_web == "$new_web" ]] || services+=(web)
    [[ $old_bot == "$new_bot" || $promise == restart-bot ]] ||
        refuse "this deploy would restart the bot, but its summary said it wouldn't"

    git checkout --quiet --detach "$commit"
    if ((${#services[@]} > 0)); then
        pull_images "$deployed" "${services[@]}"
        start "$NEXT_ENV" "${services[@]}" || go_back "$deployed" "${services[@]}"
        remove_old_images bot "$(env_value BOT_TAG)" "$bot_tag"
        remove_old_images web "$(env_value WEB_TAG)" "$web_tag"
    fi
    mv "$NEXT_ENV" "$CURRENT_ENV"
    echo "Deployed $commit. Replaced: ${services[*]:-nothing, it was already running}."
}

env_value() {
    sed -nE "s/^($1|IMAGE_TAG)=//p" "$CURRENT_ENV"
}

write_next_env() {
    {
        grep -vE '^(IMAGE_TAG|DEPLOYED_COMMIT|BOT_TAG|WEB_TAG)=' "$CURRENT_ENV" || true
        printf 'DEPLOYED_COMMIT=%s\nBOT_TAG=%s\nWEB_TAG=%s\n' "$@"
    } >"$NEXT_ENV"
}

service_hash() {
    git show "$2:$COMPOSE_FILE" | docker compose --project-directory . --env-file "$1" --file - config --hash "$3"
}

compose() {
    docker compose --project-directory . --env-file "$1" --file "$COMPOSE_FILE" "${@:2}"
}

pull_images() {
    compose "$NEXT_ENV" pull --quiet --policy missing "${@:2}" && return
    git checkout --quiet --detach "$1"
    refuse "couldn't download the new images"
}

start() {
    compose "$1" up --detach --no-build --pull never --no-deps --wait --wait-timeout "$HEALTH_SECONDS" "${@:2}" &&
        { web_answers || [[ " ${*:2} " != *" web "* ]]; }
}

web_answers() {
    curl --silent --show-error --fail --output /dev/null --max-time 5 --retry 10 --retry-delay 1 --retry-all-errors \
        "$WEB_URL" && return
    echo "The web app doesn't answer on $WEB_URL"
    return 1
}

go_back() {
    echo "The new version is not healthy. Its last log lines, shortened:"
    show_logs "${@:2}" || true
    git checkout --quiet --detach "$1"
    if start "$CURRENT_ENV" "${@:2}"; then
        echo "FAILED. Went back to the previous version, $1, and it is healthy."
    else
        echo "FAILED. The previous version is not healthy either: the server needs you now."
    fi
    exit 1
}

show_logs() {
    compose "$NEXT_ENV" logs --no-log-prefix --tail 200 "$@" 2>&1 |
        grep -oE '"(event|message|msg|error)":"[^"]*"|^[A-Za-z]*[Ee]rror: .*' |
        sed -E -e 's/[^ "]*@[^ "]*/***/g' -e 's/[A-Za-z0-9+/_=]{24,}/***/g' -e 's/[0-9]+(\.[0-9]+){3}|[0-9]{6,}/***/g' |
        cut -c 1-300 |
        tail -n "$SHOWN_LOG_LINES"
}

remove_old_images() {
    local image=$IMAGE_PREFIX-$1
    [[ $2 != "$3" ]] || return 0
    docker image ls --format '{{.Repository}}:{{.Tag}}' "$image" |
        grep -vxF -e "$image:$2" -e "$image:$3" -e "$image:<none>" |
        xargs -r docker image rm || true
}

main "$@"
