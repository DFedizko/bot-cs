# ADR-0014: Sign in with Google, using Better Auth

- **Date:** 2026-12-25
- **Status:** Accepted
- **Deciders:** DFedizko

## Context

The HTTP API had no authentication: whoever reached it could read the balances and change what the bot buys. That was acceptable while it answered only on the owner's computer or through a private tunnel. Before the app is opened to the internet, every request must come from a signed-in person.

One person uses the app. We want no password to choose, store or lose, and no user management. Signing in must work the same way in development and in production.

## Decision

We will sign in with Google and nothing else, through the [Better Auth](https://better-auth.com) library, and let in only the one email address in the settings.

- **Only a verified, allowed email enters.** The check runs before anything is stored, so a refused account leaves no user and no session. It runs again on every request, so changing the setting ends the old sessions.
- **Routes are closed by default.** A decorator around the `HttpServer` refuses a request without a session before the controller runs. A route that must be open says so when it registers. Forgetting to say anything leaves a route closed, which is a mistake we notice, instead of open, which is one we don't.
- **Authentication lives in `src/packages/`, not in a bounded context.** Who may open the app says nothing about bidding, buying or selling, and has no rules of the business. The contexts, their controllers and their handlers don't know it exists.
- **Better Auth stays behind an adapter.** The rest of the bot knows two small ports: one tells whether a request is signed in, the other starts and finishes a sign-in. We expose only the four routes the app needs, and the library's other endpoints are not reachable.
- **The frontend doesn't know the library either.** It calls our API, like any other feature.
- **Sessions last 30 days**, are stored in the bot's SQLite database, and end when the person signs out.

The alternatives:

| Alternative            | Why not                                                                                                                             |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `openid-client`        | It speaks the protocol with Google correctly, but the sessions, the cookies and their protections would be our own code to maintain |
| Clerk                  | A hosted service: signing in to our own bot would depend on another company, and its users would live there                         |
| Our own implementation | The least code from others, but mistakes in this kind of code are easy to make and hard to notice                                   |

## Consequences

- A new route is protected without its author doing anything.
- The bot needs five more settings, and doesn't start without them.
- We depend on Google to sign in. If it is unavailable, open sessions keep working and new ones wait.
- **We must keep Better Auth up to date.** It is a library in a sensitive place that publishes security fixes often. Its version is pinned, so each update is a deliberate change.
- **Session tokens are stored as they are in SQLite**, as the library does. Whoever can read the database file can use an open session, so the file deserves the same care as the settings.
- The library requires a table for verifications that this way of signing in never fills.
- Revisit this if a second person needs access with different permissions, or if the app needs another way to sign in.
