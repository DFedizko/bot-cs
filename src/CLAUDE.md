# The bot (backend)

Bun + TypeScript. It connects to CSGOEmpire's WebSocket, evaluates new items against the wanted items, bids in auctions, keeps balances and reservations in sync per account, receives bought items through Steam, and exposes an HTTP API for the frontend. The rules of the root `CLAUDE.md` apply here too.

## Read before you change

- **Tests:** [`test/CLAUDE.md`](../test/CLAUDE.md) before writing or changing any test.
- **Architecture:** [`src/ARCHITECTURE.md`](ARCHITECTURE.md) before adding a use case, a port, an adapter, an event or a bounded context. It covers strategic DDD, the Clean Architecture layers, tactical DDD and patterns, and CQRS with events.

Summary: `src/contexts/<context>/<subdomain>/` holds each bounded context, with use-case folders in `application/` and domain-concept folders in `domain/`; dependencies point `external → infrastructure → application → domain`, and `bun run lint` enforces it.

Shared folders and bounded contexts have their own `CLAUDE.md`, which loads when you work inside them.

## File naming

kebab-case, `<name>.<role>[.<implementation>].ts`; classes take the file's name in PascalCase (`WantedItemDaoDrizzle`). For a kind not listed here, follow the nearest existing file.

- **Use cases:** `<use-case>.command.ts` / `.command-handler.ts`, `<use-case>.query.ts` / `.query-handler.ts` / `.response.ts`; route docs schema `<use-case>.response-schema.ts`.
- **Events:** `<event>.event.ts`; listeners `on-<event>-<action>.ts` (`on-outbid-counter-bid.ts`).
- **Ports:** `<name>.repository.ts`, `<name>.gateway.ts`, `<name>.dao.ts`; implementations `<port>.<implementation>.ts` (`auction.gateway.csgoempire-adapter.ts`).
- **Repositories** (`infrastructure/repositories/`) name what they use: `.dao-impl` over a DAO, `.cached`, `.in-memory`.
- **Persistence:** DAO contracts of repositories and their `<name>.row.ts` in `infrastructure/daos/`, `<name>.mapper.ts` in `infrastructure/persistence/`, `<dao>.drizzle.ts` in `external/daos/`, `<table>.schema.ts` in `external/persistence/`.
- **External APIs:** `<provider>-<area>.http.ts` (contract) / `.http.adapter.ts` (client).
- **Controllers:** `<use-case>.http-controller.ts`, `<event>.ws-controller.ts`.
- **Others:** `<name>.error.ts`, `<name>.factory.ts`.

## Imports

Use the `@/` alias (`@/packages/...`, `@/contexts/...`) for anything outside the current bounded context; relative imports inside it. Use `import type` for interfaces and types. Another bounded context is imported only through its barrel (`index.ts`, contracts only), except in composition roots.

## Backend code rules

- **Dependency inversion always.** Classes receive their collaborators through the constructor, typed by a port interface. Never `new` a concrete dependency inside a class; only composition roots (`src/composition-root/`, each context's `external/di/`) create concrete classes.
- **OOP first.** Model behaviour with classes. Use standalone functions only for small, specific cases, such as a pure helper with no state.
- **SOLID.** One responsibility per class, small focused interfaces, extend by adding adapters instead of editing use cases.
- **No generator functions** (`function*`, `yield`) unless there's no reasonable alternative.
- **Libraries stay behind adapters.** Only `packages/external`, `<context>/external` and domain primitives import third-party libraries or runtime modules. Prefer Bun-native adapters when adding new ones.

## Logging

See [ADR-0011](../adr/0011-structured-logs-read-in-a-local-grafana.md).

- Log each new behaviour's outcome once, where it's decided: done, refused (and why) or failed.
- `info`: a few lines per trade. Per item, request or timer tick: `debug`, and only on change.
- `alert` field: only when a person must act.
- Never log secrets or make a bid wait for a log.

## Bun APIs

- `Bun.serve()` for HTTP and WebSockets (see `http-server.bun-adapter.ts`, `ws-server.bun-adapter.ts`); built-in `WebSocket`, not `ws`.
- `bun:sqlite`, `Bun.redis`, `Bun.sql` instead of `better-sqlite3`, `ioredis`, `pg`.
- `Bun.file` over `node:fs`, Bun.$`cmd` instead of execa.
- Bun loads `.env` by itself; read it only through the `Env` port (`EnvZodAdapter`), never `Bun.env` / `process.env` elsewhere.
- Test globals (`describe`, `it`, `expect`, `beforeEach`, `jest`, `expectTypeOf`...) need no import (`bun-test.d.ts`); import only types from `bun:test`.
- More: `node_modules/bun-types/docs/**.md`.
