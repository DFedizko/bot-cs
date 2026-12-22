# The bot (backend)

Bun + TypeScript. It connects to CSGOEmpire's WebSocket, evaluates new items against the wanted items, bids in auctions, keeps balances and reservations in sync per account, receives bought items through Steam, and exposes an HTTP API for the frontend. The rules of the root `CLAUDE.md` apply here too.

## Read before you change

- **Tests:** [`test/CLAUDE.md`](../test/CLAUDE.md) before writing or changing any test.
- **Architecture:** [`src/ARCHITECTURE.md`](ARCHITECTURE.md) before adding a use case, a port, an adapter, an event or a bounded context. It covers strategic DDD, the Clean Architecture layers, tactical DDD and patterns, and CQRS with events.

Summary: `src/contexts/<context>/<subdomain>/` holds each bounded context, with use-case folders in `application/` and domain-concept folders in `domain/`; dependencies point `external → infrastructure → application → domain`, and `bun run lint` enforces it.

Shared folders and bounded contexts have their own `CLAUDE.md`, which loads when you work inside them:

- [`contexts/shared-kernel/CLAUDE.md`](contexts/shared-kernel/CLAUDE.md): domain concepts with the same meaning in more than one bounded context.
- [`contexts/trading/shared/CLAUDE.md`](contexts/trading/shared/CLAUDE.md): concepts and CSGOEmpire integration shared by the trading subdomains.
- [`packages/CLAUDE.md`](packages/CLAUDE.md): shared infrastructure with no business meaning (building blocks, ports and adapters, shared and HTTP errors, TypeScript type helpers).
- [`contexts/delivery/CLAUDE.md`](contexts/delivery/CLAUDE.md): the delivery bounded context (receiving bought items through Steam trade offers): its responsibilities, language and safety rules.
- [`contexts/catalog/CLAUDE.md`](contexts/catalog/CLAUDE.md): the catalog bounded context (the CS2 items that exist, with picture and rarity, searchable by name): its responsibilities, language and rules.
- [`contexts/trading/bidding/CLAUDE.md`](contexts/trading/bidding/CLAUDE.md): the bidding bounded context, the core of the bot (wanted items, evaluating items, bidding): its responsibilities, language and rules.

## File naming

kebab-case, `<name>.<role>[.<implementation>].ts`:

| Kind                           | Pattern                                                                                                                                 | Example                                                                                                                                     |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Command / handler              | `<use-case>.command.ts` / `.command-handler.ts`                                                                                         | `add-wanted-item.command-handler.ts`                                                                                                        |
| Query / handler                | `<use-case>.query.ts` / `.query-handler.ts`                                                                                             | `list-wanted-items.query-handler.ts`                                                                                                        |
| Query response (DTOs)          | `<use-case>.response.ts`                                                                                                                | `list-wanted-items.response.ts`                                                                                                             |
| Query response schema (docs)   | `<use-case>.response-schema.ts`                                                                                                         | `list-wanted-items.response-schema.ts`                                                                                                      |
| DAO / in-memory DAO            | `<name>.dao.ts` / `<name>.dao.in-memory.ts`                                                                                             | `accounts.dao.ts`, `accounts.dao.in-memory.ts`                                                                                              |
| Repository implementation      | `<name>.repository.<mechanism>.ts` in `infrastructure/repositories/`, naming what it uses: `dao-impl` over a DAO, `cached`, `in-memory` | `wanted-item.repository.dao-impl.ts` (`WantedItemRepositoryDaoImpl`), `wanted-item.repository.cached.ts`, `account.repository.in-memory.ts` |
| DAO contract of a repository   | `<name>.dao.ts` in `infrastructure/daos/`                                                                                               | `wanted-item.dao.ts` (namespace `WantedItemDao`)                                                                                            |
| Drizzle DAO                    | `<dao>.drizzle.ts` in `external/daos/`                                                                                                  | `wanted-item.dao.drizzle.ts`, `wanted-items.dao.drizzle.ts`                                                                                 |
| Drizzle table schema           | `<table>.schema.ts` in `external/persistence/`                                                                                          | `wanted-items.schema.ts` (table `bidding_wanted_items`)                                                                                     |
| Row type of a DAO              | `<name>.row.ts` in `infrastructure/daos/`, next to its DAO contract                                                                     | `wanted-item.row.ts`                                                                                                                        |
| Row mapper                     | `<name>.mapper.ts` in `infrastructure/persistence/`                                                                                     | `wanted-item.mapper.ts`                                                                                                                     |
| Event                          | `<event>.event.ts`                                                                                                                      | `bid-placed.event.ts`                                                                                                                       |
| Event listener                 | `on-<event>-<action>.ts`                                                                                                                | `on-outbid-counter-bid.ts`                                                                                                                  |
| Port                           | `<name>.repository.ts`, `<name>.gateway.ts`                                                                                             | `auction-participation.repository.ts`                                                                                                       |
| Port implementation            | `<port>.<implementation>.ts`                                                                                                            | `account.repository.in-memory.ts`, `auction.gateway.csgoempire-adapter.ts`                                                                  |
| External API contract / client | `<provider>-<area>.http.ts` / `.http.adapter.ts`                                                                                        | `csgoempire-auction.http.adapter.ts`                                                                                                        |
| Controller                     | `<event>.ws-controller.ts`                                                                                                              | `new-item.ws-controller.ts`                                                                                                                 |
| HTTP controller / input        | `<use-case>.http-controller.ts` / `.input.ts`                                                                                           | `list-wanted-items.http-controller.ts`, `list-wanted-items.input.ts`                                                                        |
| Domain error                   | `<name>.error.ts`                                                                                                                       | `insufficient-balance.error.ts`                                                                                                             |
| Factory                        | `<name>.factory.ts`                                                                                                                     | `max-for.factory.ts`                                                                                                                        |

Class names follow the file name in PascalCase (`WantedItemDaoDrizzle`, `AuctionGatewayCsgoempireAdapter`).

## Imports

Use the `@/` alias (`@/packages/...`, `@/contexts/...`) for anything outside the current bounded context; relative imports inside it. Use `import type` for interfaces and types. Another bounded context is imported only through its barrel (`index.ts`, contracts only), except in composition roots.

## Backend code rules

- **Dependency inversion always.** Classes receive their collaborators through the constructor, typed by a port interface. Never `new` a concrete dependency inside a class; only composition roots (`src/composition-root/`, each context's `external/di/`) create concrete classes.
- **OOP first.** Model behaviour with classes. Use standalone functions only for small, specific cases, such as a pure helper with no state.
- **SOLID.** One responsibility per class, small focused interfaces, extend by adding adapters instead of editing use cases.
- **No generator functions** (`function*`, `yield`) unless there's no reasonable alternative.
- **Libraries stay behind adapters.** Only `packages/external`, `<context>/external` and domain primitives import third-party libraries or runtime modules. Prefer Bun-native adapters when adding new ones.

## Logging

How and why: [ADR-0011](../adr/0011-structured-logs-read-in-a-local-grafana.md).

- A new behaviour isn't done until its outcomes are logged: what happened, what was refused and why, and what failed. Test the lines someone will rely on.
- Log an outcome once, where it's decided, with an event from the context's `*.log-events.ts` and its data in fields.
- `info` is for business steps that happen a few times per trade. Anything that repeats per item, per request or per timer tick is `debug`, or one summary line.
- Repeated checks log only when something changes.
- Add the `alert` field only when a person must act.
- Never log secrets, and never make a bid wait for a log.

## Bun APIs

- `Bun.serve()` for HTTP and WebSockets (see `http-server.bun-adapter.ts`, `ws-server.bun-adapter.ts`); built-in `WebSocket`, not `ws`.
- `bun:sqlite`, `Bun.redis`, `Bun.sql` instead of `better-sqlite3`, `ioredis`, `pg`.
- `Bun.file` over `node:fs`, Bun.$`cmd` instead of execa.
- Bun loads `.env` by itself; read it only through the `Env` port (`EnvZodAdapter`), never `Bun.env` / `process.env` elsewhere.
- Test globals (`describe`, `it`, `expect`, `beforeEach`, `jest`, `expectTypeOf`...) need no import (`bun-test.d.ts`); import only types from `bun:test`.
- More: `node_modules/bun-types/docs/**.md`.
