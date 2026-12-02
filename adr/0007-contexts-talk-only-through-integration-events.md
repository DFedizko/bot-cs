# ADR-0007: Bounded contexts talk only through integration events

- **Date:** 2026-12-02
- **Status:** Accepted
- **Deciders:** DFedizko

## Context

`src/ARCHITECTURE.md` let one bounded context make another act by dispatching one of the commands its barrel exports, and barrels listed command classes among their contracts. While building the deposit subdomain, crediting an account's balance after a sale (`Credited (10)` on CSGOEmpire) led to a proposal to export bidding's `SynchronizeAccountCommand` so that deposit could dispatch it.

Dispatching another context's command couples the sender to the receiver's use cases: the sender decides what the other context must do and when, needs to know its command and its arguments, and changes whenever the receiver's use cases change. The selling flow already works the other way ([ADR-0006](0006-selling-on-csgoempire.md)): deposit and delivery never import each other and meet only in the integration events of `shared-kernel/events/`.

## Decision

We will never let a bounded context dispatch a command of another bounded context.

- A context announces what happened in its own model by publishing an **integration event**. Integration events live in `src/contexts/shared-kernel/events/`: plain, immutable contracts with primitive or shared-kernel fields and no behaviour.
- A context that must react owns a **listener** in its own `application/` (`on-<event>-<action>.ts`) that dispatches **its own** command. The decision of what to do stays in the context that does it.
- A barrel (`index.ts`) exports only what other contexts may read: event classes and their payload types, port interfaces and DTO types. It never exports command classes for other contexts to dispatch.
- Composition roots (`src/main.ts`, the bootstrap, a context's DI modules) still wire every implementation of every context; wiring is not dispatching.

The first use is the deposit subdomain: on `Credited`, deposit publishes an integration event with the account and the credited amount, and bidding reacts with its own listener that synchronizes the account.

## Consequences

- Contexts stay independent: the publisher doesn't know who reacts, and a new reaction is a new listener in the reacting context, with no change to the publisher.
- Each cross-context flow costs one shared-kernel event and one listener instead of one exported command. The shared kernel grows with these events, so each one must carry only what every listener truly needs.
- The flow is less explicit: to follow it, read the listeners of an event, not a call. The context map in `src/ARCHITECTURE.md` lists who publishes and who listens to each event.
- `delivery`'s barrel still exports command classes. No other context dispatches them today; they are removed from the barrel when delivery is next changed.
- We would revisit this only for a request that needs an immediate answer from another context; that case uses a read port, never a command.
