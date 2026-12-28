# ADR-0016: Serve the web app over HTTPS on a public address

- **Date:** 2026-12-28
- **Status:** Accepted
- **Deciders:** DFedizko

## Context

[ADR-0012](0012-run-in-production-in-containers.md) kept everything private, because the API had no authentication, and said that a public address would be a new decision. Now every request needs a signed-in person ([ADR-0014](0014-sign-in-with-google-using-better-auth.md)), so the web app can be opened from any device.

A public address brings new needs: encrypted traffic, a certificate that never expires unnoticed, and an answer for the strangers who will find it.

This record replaces only the point "Nothing is public" of ADR-0012. The rest of it still holds.

## Decision

We will serve the web app and its API over **HTTPS only**, at one public host name, with the Caddy we already run.

- **Caddy gets and renews the certificate by itself**, from Let's Encrypt. HTTP only redirects to HTTPS.
- **The bot still publishes no port.** Only Caddy is reachable, and it forwards the API calls to the bot.
- **The host name is one setting on the server**, `PUBLIC_HOST`. The bot's own address for signing in is made from it, so the two can't differ. Changing the domain means changing this setting and the address registered in Google.
- **Without that setting, nothing starts.** Docker Compose refuses the file before it touches the running containers.
- **The certificates live in a volume**, so replacing the container doesn't ask for new ones and reach the limits of Let's Encrypt.
- **Any other host name, or the plain IP address, gets no answer.** The connection is closed.
- **The container keeps its limits.** Caddy listens on high ports, so it needs no administrator and no extra capability.
- **Security headers go on every HTTPS answer**: HSTS, a Content Security Policy, no guessing of content types, no framing, and no referrer to other sites.
- **Images may come only from the three hosts the catalog uses.** Scripts may come only from the app itself.
- **Inline styles are allowed.** The library that animates numbers adds its own, and the dashboard breaks without them.
- **A request to the API carries at most 1 MB.** The bot reads a request before it checks who sent it, so a stranger could fill its memory.
- **A visitor can't choose the address we see.** Caddy replaces the `X-Forwarded-For` header that a visitor sends.
- **The same file runs locally.** With a name that ends in `.localhost`, Caddy signs its own certificate.

The alternatives:

| Alternative                         | Why not                                                                                       |
| ----------------------------------- | --------------------------------------------------------------------------------------------- |
| Keep the private connection         | Safe, but the app opens only on a device that was set up for it                               |
| A proxy service in front of the app | Hides the server and filters traffic, but another company would read everything, sessions too |
| Another container for HTTPS         | One more thing to run and update, for what Caddy already does                                 |
| A strict policy for styles too      | Every library update could break the look of the app, with no test to notice it               |

## Consequences

- The app opens from any device, and anyone on the internet can reach its sign-in page.
- The host name becomes public, because every certificate is listed in public logs.
- Signing in protects everything except the health check and the sign-in itself, so a mistake there now matters much more.
- The domain must point to the server, with ports 80 and 443 open, or the certificate can't be issued or renewed.
- After a visit, browsers refuse plain HTTP for this host for a year.
- An image from a new host is blocked until it is added to the policy.
- Losing the volume only means asking for a new certificate.

We will revisit this decision if the app needs more than one host name, or a service in front of it to filter traffic.
