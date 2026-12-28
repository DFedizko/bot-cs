# ADR-0012: Run in production in containers

- **Date:** 2026-12-23
- **Status:** Accepted; its point "Grafana stays local" is superseded by [ADR-0015](0015-run-grafana-on-the-server-too.md), and its point "Nothing is public" by [ADR-0016](0016-serve-the-web-app-over-https.md)
- **Deciders:** DFedizko

## Context

The bot ran on the user's computer, so it stopped whenever that computer slept, lost its connection or was turned off. An auction lasts minutes and a delivery has a deadline, so every stop can cost coins. The bot needs a machine that is always on.

That machine should run exactly what was tested, start again by itself, and leave no room for a second copy of the bot: two bots on one account would bid against the same balance and handle the same trades. It also holds the credentials of the accounts, so as little as possible should be reachable from outside.

[ADR-0011](0011-structured-logs-read-in-a-local-grafana.md) allowed Docker only for optional local tools. This record replaces that section, "Docker: optional local tools only". The rest of ADR-0011 still holds.

## Decision

We will run the bot and the web app in production as **two containers on one server**, described by `compose.production.yaml`. In development, both still run directly on Bun.

- **One image for each app.** The bot's image holds Bun and the source. The web app is built into static files, served by **Caddy**, which also forwards the web app's API calls to the bot.
- **SQLite needs no container.** It is a file that the bot opens ([ADR-0009](0009-sqlite-and-drizzle-for-persistence.md)). The database and the logs live on the server, outside the images, so replacing a container never replaces them.
- **Exactly one bot.** The container has a fixed name and a single replica.
- **Containers get the least they need.** They don't run as an administrator, have no extra system capabilities and have a memory limit.
- **Nothing is public.** The bot publishes no port. The web app listens only on the server itself, and is reached through a private connection. Giving it a public address is a new decision.
- **Secrets stay on the server.** They are in no image, no repository and no pipeline.
- **`GET /health` says when the bot is ready.** It answers 503 until the startup finishes, then 200, and Docker uses it as the health check. It doesn't follow the connection to CSGOEmpire afterwards; the logs do.
- **Third-party images have an exact version.** Only our own two images use `latest`, for the reason in [ADR-0013](0013-deploy-from-main-with-github-actions.md).
- **Grafana stays local.** The server keeps only the log files. The stack in ADR-0011 can take up to 1.9 GB of memory, more than the bot and the web app together.

The alternatives:

| Alternative                      | Why not                                                                                                |
| -------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Bun directly on the server       | The server would need the right version of every tool, kept equal to development by hand               |
| One container for both apps      | A change in the web app would restart the bot                                                          |
| Kubernetes or a managed platform | Built for many copies on many machines. We need one copy on one, with its database in a file beside it |

## Consequences

- The bot no longer depends on a personal computer, and starts again after a failure or a restart of the server.
- Development and production use the same versions of Bun and of every library, fixed by the images and the lock files.
- Production and development have separate databases and logs. What one records, the other doesn't see.
- A local bot must run with `NODE_ENV=development`, which only logs what it would do. In production mode, it would be a second bot on the same account.
- The local Grafana doesn't see the production logs unless someone copies the files.
- One server is a single point of failure, which we accept for one user.

We will revisit this decision if the web app needs a public address, if there are more users, or if SQLite no longer fits.
