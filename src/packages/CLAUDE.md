# packages

`src/packages/` is **not a bounded context**. It holds what every context reuses and that has **no business meaning**: building blocks for the tactical DDD model, shared ports and adapters, shared errors (including HTTP errors), and TypeScript language helpers. Nothing here knows about CS2, skins, auctions or any marketplace; if it does, it belongs in a context or in `src/contexts/shared-kernel/`.

## Folders

- `building-blocks/`: base classes of the model, CQRS and event sourcing (`ValueObject`, `Entity`, `AggregateRoot`, `Command`, `Query`, `Fact`...). Pure TypeScript.
- `domain-primitives/`: generic value objects (`Money`, `Percentage`, `UUID`, `Instant`...). Pure; a library only when wrapped (`decimal.js` inside `Decimal`).
- `error/`: shared errors with no protocol (`DomainError`, `ConcurrencyConflictError`...). Pure.
- `application/`: cross-cutting ports the use cases depend on (`CommandBus`, `EventBus`, `Logger`, `Clock`, `DeferredCommandQueue`...). No I/O.
- `infrastructure/`: technical ports (`HttpClient`, `HttpServer`, `WsClient`...), HTTP errors, and adapters that need no library: command bus and its retry on conflict, deferred commands, event upcasting, in-memory filter, sort and paging. No third-party library.
- `external/`: adapters backed by a library or runtime API. The only place libraries are imported.
- `types/`: TypeScript helpers that fill gaps in the language. No runtime code.

## Rules

- Dependencies point inward, as in a context: `external → infrastructure → application → building-blocks / domain-primitives / error / types`. Pure folders never import `infrastructure/` or `external/`.
- Never import from `src/contexts/`. Packages serve the contexts, not the other way round.
- Add something here only when a second context (or a second subdomain) needs it, or when it is clearly generic infrastructure. Otherwise keep it next to its only user.
- The interface belongs to whoever uses it: ports used by use cases live in `application/`, contracts used by interface adapters live in `infrastructure/`, and implementations that use a library or the outside world live in `external/<concern>/` named `<port>.<implementation>-adapter.ts` (`http-client.axios-adapter.ts`, `ws-server.bun-adapter.ts`). Adding a provider means adding an adapter, never editing the port's users.
- Errors carry an `UPPER_SNAKE_CASE` `code`. Domain errors extend `DomainError`; protocol errors extend `HttpError` with an `HttpStatus`.
- Log event names live in each context's `*.log-events.ts` catalogue. Renaming an event, or a field a dashboard reads, breaks the Grafana dashboards in `external/observability/grafana/dashboards/`: update them in the same change. A test checks the event names, not the fields.
- `types/` holds only generic type utilities with no domain meaning, named after what they do (`subset.ts`).
- Every context depends on this folder: run the whole test suite (`bun test`) after changing it, and keep public signatures backwards compatible unless the change is the point of the task.
- Tests mirror the folders under `test/packages/` (see `test/CLAUDE.md`).
