# ADR-0009: SQLite and Drizzle for persistence

- **Date:** 2026-12-09
- **Status:** Accepted
- **Deciders:** DFedizko

## Context

Every repository has been in memory since [ADR-0001](0001-keep-in-memory-repositories.md), so the wanted items a user manages through the API are lost on every restart. ADR-0001 named this as a reason to revisit it. The next bounded context (`trade-records`) also needs durable data, so the first database must be a generic foundation that any context can build on without leaking storage into the domain.

The bot runs as one process on one machine. Bidding is the core and its edge is speed ([ADR-0002](0002-synchronous-buses-for-the-core.md)): evaluating an item must never wait on I/O.

## Decision

We will persist data in **SQLite through `bun:sqlite`**, one database file (path from the `Env` port, `DATABASE_PATH`, default `data/bot.sqlite`), with **Drizzle ORM** (`drizzle-orm`, its `bun-sqlite` driver) and **drizzle-kit**. There is no database server to run: the file lives next to the bot, Bun ships the driver, and Drizzle gives typed queries and generated migrations without hiding SQL.

**Migrations**

- Migrations are generated, never written by hand: change a Drizzle schema, run `bun run db:generate` (`drizzle-kit generate`), and commit the numbered SQL file with its snapshot. `drizzle-kit push` is never used.
- An applied migration file is never edited; a fix is a new migration.
- One `migrations/` folder at the repository root (one database, one history). `drizzle.config.ts` collects every context's `*.schema.ts` by glob. `bun run db:check` (`drizzle-kit check`) is part of the checks.
- At startup the bot copies the database file to a timestamped backup (`data/backups/`, keeping the latest ten), then applies pending migrations with Drizzle's `migrate()`, before anything reads or writes. A failed migration stops startup.
- Tests run every migration on a `:memory:` database, which proves the whole chain from an empty database.

**Layers.** The database is integrated like an external API:

| Layer                                    | What goes there                                                                                                                                                                                |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/packages/external/database/`        | Shared, no business meaning: the one Drizzle client over `bun:sqlite`, bound once in DI as a singleton; the migration runner; the backup; its DI module                                        |
| `src/packages/infrastructure/database/`  | The ports of the backup and the migrator, and the startup step that runs them in order                                                                                                         |
| `<context>/application/`                 | Repository contracts (`domain/` only when a domain service needs one), and the DAO contracts a use case uses, such as a query handler's                                                        |
| `<context>/infrastructure/repositories/` | Repository implementations, database agnostic: they never import Drizzle, `bun:sqlite` or a schema. They call a DAO contract that returns plain rows and map those rows to aggregates and back |
| `<context>/infrastructure/daos/`         | The DAO contracts a repository uses, next to the row types they return (plain contract types)                                                                                                  |
| `<context>/infrastructure/persistence/`  | The mappers (anti-corruption layer) that turn a row into an aggregate (through its factory) or a DTO, and back                                                                                 |
| `<context>/external/daos/`               | DAO implementations (`<dao>.drizzle.ts`): the only code that touches Drizzle and the tables. They return rows or DTOs, never aggregates                                                        |
| `<context>/external/persistence/`        | That context's Drizzle table schemas (`*.schema.ts`), which drizzle-kit reads to generate migrations                                                                                           |

**Repositories stay repositories.** A repository loads and saves whole aggregates and only command handlers (and the repository that caches it) use it. Its contract stays in `application/`; its implementation lives in `infrastructure/repositories/`, named after what it uses (`wanted-item.repository.dao-impl.ts` over a DAO, `wanted-item.repository.cached.ts` for the cache), and depends only on a DAO contract of its own layer (`infrastructure/daos/`) or on a generic data-source contract in `src/packages/infrastructure/`, never on Drizzle.

**DAOs reach the data.** A DAO's implementation in `external/daos/` is the only code that reads or writes a table, and it returns plain rows or DTOs, never aggregates. Its contract lives with whoever uses it: in `infrastructure/daos/` when a repository uses it, in the use case's folder in `application/` when a query handler uses it ([ADR-0004](0004-query-side-query-bus-daos-and-dtos.md)).

**Segregated contracts, only where needed.** Each repository's and each DAO's interfaces are grouped in a TypeScript namespace, one small interface per operation (`WantedItemRepository.FindByName`, `WantedItemRepository.Save`, `WantedItemDao.Upsert`), and an interface of the same name extends them all to form the whole contract (`interface WantedItemRepository extends WantedItemRepository.FindByName, …`). A class that implements or needs the whole contract uses the whole one (`implements WantedItemRepository`, `dao: WantedItemDao`). Only a consumer that uses less than the whole contract depends on the parts it uses (`WantedItemRepository.FindByName & WantedItemRepository.Save`). A contract with a single operation has nothing to segregate: it is one plain interface, with no namespace (`WantedItemsDao`). Namespaces hold types only.

**No anemic models.** Aggregates are not mirrors of tables. A mapper rebuilds an aggregate only through its own factory (`fromPrimitives`), which re-checks every invariant and records no events, and saves it from `toPrimitives()`; it never sets fields one by one. Invariants, lifecycle and encapsulation stay in the domain, and state changes only through the aggregate's intention-revealing methods. Storage-only columns (such as `updated_at`) belong to the row the repository writes, not to the aggregate.

**Each bounded context owns its tables.** Table names carry the context's prefix (`bidding_wanted_items`). Only that context's DAOs read or write them; a context never changes another context's state. There are no foreign keys or joins across contexts: another context's id is stored as a plain reference. `bun run lint` forbids importing another context's `external/persistence/` or `external/daos/`.

**Portable column types:** money in integer cents, times as epoch milliseconds (integers), booleans as 0/1, enums as text with a `CHECK`.

**The limit of database independence is the schema.** Drizzle schemas are per dialect: moving to Postgres would rewrite the schema files and regenerate the migrations, while mappers, ports, the domain and the use cases stay unchanged.

**Wanted items stay in memory for the bidding flow.** A cached repository in `infrastructure/repositories/` implements the `WantedItemRepository` contracts by wrapping the database-agnostic repository, which talks to the Drizzle DAO. It loads every wanted item into memory at startup, before the CSGOEmpire WebSocket starts evaluating, and serves every read from memory. On `save` and `removeByName` it writes to the database first and updates memory only after the write succeeds; if the write fails, the command fails and memory is unchanged, so the two never drift. The wanted items list query reads through a Drizzle DAO. `Account`, `AuctionParticipation` and `Delivery` stay in memory: they are rebuilt from CSGOEmpire at startup.

**Support tables** (history, failed events, sync cursors), which later contexts may add, exist to support the application (idempotency, auditing, a local dead letter queue, reconciliation checkpoints). They don't persist aggregates or business data, and they follow the same ownership and naming rules.

This decision supersedes ADR-0001 for wanted items; the other aggregates keep ADR-0001.

## Consequences

- Wanted items survive restarts, and the next contexts get a ready, generic database package.
- The bidding flow keeps doing no I/O to evaluate an item: the cached repository answers from memory, at the cost of keeping every wanted item in memory and writing through on each change.
- Startup now depends on the database: a failed migration or an unreadable file stops the bot, which we prefer to running with a schema it doesn't expect.
- Every schema change needs a generated migration and a review of its SQL; the backup gives a way back from a bad one.
- One SQLite file means one writer process. Revisit this decision when the bot runs as several processes or moves to Postgres.
