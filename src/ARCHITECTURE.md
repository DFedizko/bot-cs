# Backend architecture

How the bot (`src/`) is built. Four ideas, each at its own level: **Strategic DDD** splits the system into bounded contexts, **Clean Architecture** layers each context, **tactical DDD** builds the model inside a layer, and **CQRS with events** describes how state changes and how the app reacts.

## 1. Bounded contexts

Each context has its own language and model. A concept may exist in two contexts with different meanings; each models only what it needs.

```
src/contexts/
  shared-kernel/   what every context agrees on (wear names, rarities, currencies) and the integration events
  trading/         core domain: buying skins for profit
    shared/        shared kernel of the trading subdomains (CoinCent, Float, CSGOEmpire session)
    bidding/       the core: wanted items, item evaluation, auctions, balance and bids
    deposit/       selling our items on CSGOEmpire, no domain model
  delivery/        supporting: receiving and sending items through Steam trade offers
  trade-records/   supporting: the story and profit of every trade, event sourced (ADR-0010)
  catalog/         supporting: CS2 reference data and its search, no domain model
  activity/        supporting: what the bot sees and does, live and read only, no domain model (ADR-0017)
```

`src/packages/` is not a context: it holds shared infrastructure with no business meaning.

### Context map

Who depends on whom. Update it in the same change that adds a dependency.

**Integration events** (`shared-kernel/events/`; neither side imports the other):

- `bidding` → `trade-records`: purchase attempts.
- `deposit` → `delivery`: `ItemSold`.
- `deposit` → `bidding`: `DepositCredited`, to re-read the balance.
- `deposit` → `trade-records`: every step of a sale.
- `delivery` → `deposit`: `SaleOfferSent`.
- `delivery` → `trade-records`: purchases confirmed, items received, items inspected (`ItemInspected`), sale offers accepted or cancelled.
- `trade-records` → `delivery`: `TradeLockEnded`, to inspect an item Steam didn't show on arrival.
- `bidding`, `deposit`, `delivery`, `trading/shared` → `activity`: every fact the live page shows; `activity` publishes nothing.

**Direct dependencies:**

- Every context → `shared-kernel`. Changing it affects everyone, so keep it small and stable.
- `bidding`, `deposit` → `trading/shared`.
- `delivery`, `trade-records` → the CSGOEmpire clients `trading/shared` binds, only in their DI wiring.
- `bidding` → `catalog`'s lookup, only in the wanted items list query, never in the bidding flow (ADR-0002).
- `trade-records` → `catalog`'s lookup and `bidding`'s balance lookup, read side only.
- `activity` → `trade-records`'s latest trade steps, read side only.

### Communication between contexts

- A context **reads another's contracts, never its internals**, and only through its barrel: the `index.ts` at its root. The barrel exports event classes, port interfaces and DTO types, **never commands**. Never import a deep path into another context.
- A context **never changes another's data and never dispatches its commands**. It publishes an integration event in `shared-kernel/events/`; the context that must react has its own listener, which dispatches its own command ([ADR-0007](../adr/0007-contexts-talk-only-through-integration-events.md)).
- The consumer translates the other context's data into its own terms in its own `infrastructure/` (anti-corruption layer).
- Only composition roots (`src/composition-root/`, each context's `external/di/`) may know every implementation.

### Folders say what the app does

- **`application/`**: one folder per use case, named as a verb phrase (`place-bid/`). It owns the command, its handler, the events it publishes, the listeners that trigger it and the ports only it needs.
- **`domain/`**: one folder per concept, named as a noun (`wanted-item/`), with the aggregate and everything that belongs to it. A domain service of no single aggregate sits at the `domain/` root.
- Never group by technical type (`commands/`, `services/`, `utils/`) there. Technical names belong only in `infrastructure/` and `external/`.

## 2. Clean Architecture inside a context

Dependencies point inward only: `external → infrastructure → application → domain`. `bun run lint` enforces it, along with the barrels and where libraries may be imported. When it reports an error, fix the dependency; never loosen the config.

- **`domain/`**: aggregates, value objects, specifications, domain services and errors. No library, except inside a domain primitive (`decimal.js` in `Decimal`).
- **`application/`**: use cases and the ports they need. Ports speak in domain objects or plain DTOs shaped for the use case, never in a provider's types.
- **`infrastructure/`** (interface adapters): converts between the outside's format and ours. Gateways map a provider's model to the port's DTOs, repositories map aggregates to storage, controllers validate input and call a bus. No library, no business rules. It declares the contracts `external/` implements, typed exactly as the provider documents them.
- **`external/`**: the only layer that touches a library, a runtime API or the outside world. No business rules and no mapping to the domain, so swapping a library changes only this layer.

Only composition roots create concrete classes. Everything else receives its collaborators through the constructor, typed by a contract.

### The interface belongs to whoever uses it

A contract lives in the layer that **uses** it, and its implementation in the next layer out:

- **Repository or gateway**, used by handlers: contract in the use case's folder (the `application/` root when shared; `domain/` only when a domain service needs it), implementation in `infrastructure/`.
- **DAO used by a query**: contract in the query's folder, implementation in `external/daos/`.
- **DAO used by a repository**: contract and row types in `infrastructure/daos/`, implementation in `external/daos/`.
- **External API client**, used by gateways: contract in `infrastructure/http/<provider>/`, implementation in `external/http/<provider>/`.
- **Generic technical client** (`HttpClient`, `WsClient`): `packages/infrastructure/`, implementation in `packages/external/`.
- **Any other technology**: contract in `infrastructure/`, implementation in `external/`.

### Persistence

SQLite through `bun:sqlite`, with Drizzle schemas and generated migrations ([ADR-0009](../adr/0009-sqlite-and-drizzle-for-persistence.md)).

- **Only DAO implementations touch Drizzle and the tables.** They return rows or DTOs, never aggregates. Schemas live in `external/persistence/`, row mappers in `infrastructure/persistence/`.
- **Repositories are database agnostic.** They depend on a DAO contract and rebuild aggregates only through `fromPrimitives` and `toPrimitives()`, never field by field.
- **Aggregates never mirror tables.** Columns only storage needs (`updated_at`) belong to the adapter.
- **Segregated contracts:** a contract with several operations is a namespace with one small interface each (`WantedItemRepository.FindByName`) and an interface of the same name that extends them all. A consumer that uses less depends on just its parts. A contract with one operation is a plain interface.
- **Each context owns its tables**, prefixed with its name (`bidding_wanted_items`). No foreign keys, joins or DAOs across contexts.
- Money in integer cents, times in epoch milliseconds, booleans as 0/1, enums as text with a `CHECK`.

### When a context needs no domain layer

When the rules aren't ours (a provider's reference data) or the context only moves and reads data, skip `domain/`:

- Handlers work as transaction scripts, through ports and plain DTOs.
- Adapt the data in `infrastructure/` and reject only what the use cases can't work with.
- **No aggregate, no repository:** use a DAO or a gateway.
- Small value objects for data we do own are fine. The other layers and the dependency rule stay the same.

## 3. Tactical DDD

Every domain object **must extend its building block** from `src/packages/building-blocks/`: `ValueObject`, `Entity`, `AggregateRoot` or `EventSourcedAggregateRoot`, `DomainEvent`, `DomainError`, `Specification`.

- **Value object:** immutable, validated in the constructor, equal by value. An immutable object with no identity is a value object even when it is computed rather than validated (`TradesPerformance`, `CapitalForecast`). Never hand-roll an immutable class with a private constructor instead.
- **Entity:** has an identity, which is a value object.
- **Aggregate:** a consistency boundary with one repository.
    - Private constructor. `create(props)` makes a new one and records its events; `fromPrimitives(primitives)` rebuilds it, re-checking every invariant and recording nothing.
    - All changes go through its methods.
- **Domain error:** one class per file in `errors/`, with a message and an `UPPER_SNAKE_CASE` code.
- **Domain service:** holds no state and only computes, for logic that belongs to no single aggregate (`BidIncrementer`).
- **Specification:** composable business predicates (`and`, `or`, `not`).

### Patterns

Prefer the patterns already in the code before inventing a structure:

- **Decorator** to add caching, logging, retries or pacing around a port (`WantedItemRepositoryCached`).
- **Strategy** (`StrategyContext`, `StrategyHandler`) to pick behaviour by key, instead of a chain of conditions.
- **Factory** for creation that must choose or validate (`MaxForFactory`).
- **Specification** for business rules that combine.

A new pattern is welcome. It's an architecture decision: propose an ADR (`adr/`).

## 4. CQRS and events

### Commands change state

Every change of state is a **command** handled by exactly one handler.

- A command is an imperative (`PlaceBidCommand`) with a snake_case `COMMAND_NAME` and only read-only primitives.
- Its handler loads the aggregate, lets the **domain** decide, saves, calls gateways, then publishes what happened. It holds no business rules and returns `Promise<void>`: whoever needs the outcome listens to the event or asks a query.
- Controllers, event listeners and the bootstrap dispatch commands.

### Queries read state

Reads have no side effects and go through the `QueryBus` ([ADR-0004](../adr/0004-query-side-query-bus-daos-and-dtos.md)). The `cqrs-query` skill has the recipe.

- Only drivers, such as HTTP controllers, ask queries: never a command handler, a listener or another query handler.
- The handler reads through its own DAO, which returns DTOs of primitives, never aggregates.
- Responses are objects, never bare arrays. A missing resource is a thrown not-found error.

### Events announce what happened

An event is a past-tense fact (`BidPlacedEvent`) with a snake_case `EVENT_NAME` and a payload of primitives. [ADR-0002](../adr/0002-synchronous-buses-for-the-core.md) decides which bus carries it.

**Did one of our aggregates change state?**

- **Yes: domain event.** The aggregate records it itself (`this.record(...)`) in the method that changes its state. It lives in `domain/<aggregate>/events/`. The handler saves first, then publishes `aggregate.pullDomainEvents()`, so listeners never see a fact that wasn't stored.
- **No: application event.** An outcome of a use case or of the outside world (an item approved, an offer not found). The handler or listener builds and publishes it, and it lives in the folder of the use case that produces it.

An **integration event** is for other contexts to react to. It extends `IntegrationEvent`, holds only primitives and no behaviour, and lives in `shared-kernel/events/`. Domain layers never import it.

### Listeners react

A listener subscribes to one event, may apply rules, and dispatches zero or more commands. It never changes state itself. Named `On<Event><Action>` (`on-outbid-counter-bid.ts`), it lives in the folder of the use case it **triggers**.

### Adding a use case

1. Create `application/<use-case>/` with the command and its handler, tests first.
2. Put the decisions in the aggregate or a domain service, not in the handler.
3. Declare new ports where they are used, and implement them one layer out.
4. Publish an event for every fact other use cases may care about.
5. React to another use case's event with a listener in the folder of the use case it triggers.
6. Register the handler and listeners in the context's `external/di/`. If another context must react, publish an integration event and update the context map.
