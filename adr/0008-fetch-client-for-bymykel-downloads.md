# ADR-0008: Fetch HTTP client for the ByMykel downloads

- **Date:** 2026-12-09
- **Status:** Accepted
- **Deciders:** DFedizko

## Context

The catalog downloads every tradable CS2 item from twelve ByMykel files when the bot starts, about 47,000 rows in all. The downloads went through the shared HTTP client that `HttpClientFactoryAdapter` builds, which is backed by axios (`http-client.axios-adapter.ts`).

Measured while adding every tradable item to the catalog, the axios client kept about 170 MB of downloaded data alive after the catalog had loaded, so the bot held 81.7 MB after load with half the rows. `src/packages/external/http/client/` already had a second implementation of the same `HttpClient` port, `HttpClientFetchAdapter`, built on Bun's native `fetch`.

## Decision

We will download the ByMykel files with `HttpClientFetchAdapter`, bound in the catalog's DI module, instead of the client from the shared HTTP client factory.

The catalog still depends only on the `HttpClient` port. The CSGOEmpire clients keep using the shared factory; this decision covers only the catalog's bulk downloads.

## Consequences

- Memory kept after load dropped to about 29–31 MB with twice the rows. Peak memory during startup is higher (about 418–455 MB), because the twelve files download at the same time.
- There are now two HTTP client implementations in use. A behaviour added to the shared factory (default headers, retries, logging) doesn't reach the catalog unless it is added to the fetch adapter too.
- `src/CLAUDE.md` already prefers Bun-native adapters; revisit this decision if the shared factory moves to `fetch`, so that one client serves every context again.
