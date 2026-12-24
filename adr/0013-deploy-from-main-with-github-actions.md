# ADR-0013: Deploy from main with GitHub Actions

- **Date:** 2026-12-24
- **Status:** Accepted
- **Deciders:** DFedizko

## Context

Production runs in containers ([ADR-0012](0012-run-in-production-in-containers.md)). Updating them by hand is slow, easy to do differently each time, and lets production drift from `main`.

Restarting the bot has a cost: while it is off, it can't bid or accept a delivery. So updates should be short, and a change in the web app shouldn't restart the bot at all.

The first version of the pipeline had its own scripts to find what changed, name images by their content, plan each deploy, and go back after a failure. It worked, but it was about 1,400 lines, with its tests, for something Docker mostly does already. We replaced it on the same day.

## Decision

We will deploy every push to `main` with one GitHub Actions workflow, `.github/workflows/ci-cd.yaml`, and no scripts of our own. Each step needs the previous one to pass:

1. **Check** the bot (lint, types, tests) and the web app (lint, types), in parallel. Pull requests run this step too.
2. **Build** both images, in parallel, and store them in GitHub's registry.
3. **Deploy**: the server downloads the images, and Docker Compose replaces the containers that changed and waits until they are healthy.

- **Docker decides what changed.** The build cache gives an unchanged app the same image, and Compose leaves a container alone when its image is the same. That is why our images use `latest`: a new tag for each commit would restart both apps every time.
- **Web tests run locally, not in the pipeline.** The commit hook runs them when `web/` changes. They are the slowest checks, and the pipeline should stay short.
- **The pipeline knows no secret of the bot.** It can only ask the server to update itself.
- **Third-party actions are pinned to a commit**, and each job gets only the permissions it needs.

The alternatives:

| Alternative                              | Why not                                                                                   |
| ---------------------------------------- | ----------------------------------------------------------------------------------------- |
| Our own scripts for changes and rollback | More precise, but too much code to maintain for one server                                |
| An approval before each deploy           | Lets the user choose the moment, but adds a step to every change, including the web app's |
| Building on the server                   | No registry, but the build would compete with the bot for memory and processor            |

## Consequences

- A merge reaches production in about two and a half minutes. The bot is off for about two seconds of it, because everything else happens while the old version runs.
- A failed check or build never reaches production: the old version keeps running.
- **There is no automatic rollback.** If a version passes the checks but doesn't start in production, the bot is off until we revert the commit and deploy again.
- A merge that changes the bot restarts it even during an auction. The bot saves the auctions it is in and returns to them, but an auction that ends in those seconds is lost.
- When GitHub's cache expires, an unchanged app may get a new image and restart once.
- A web test that breaks because of a change outside `web/` is only seen when someone runs the web tests.
- A change that needs a new environment variable must say so in its pull request, because the variable has to be on the server before the merge.

We will revisit this decision if a broken version reaches production, or if restarts start to cost auctions.
