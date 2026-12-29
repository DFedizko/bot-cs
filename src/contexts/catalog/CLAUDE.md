# catalog

The **catalog** bounded context is a supporting subdomain: it owns the list of **tradable CS2 items that exist** (every skin × wear × StatTrak/Souvenir version, one per phase for Dopplers, vanilla knives and gloves, and stickers, sticker slabs, graffiti, souvenir charms, cases, music kits, patches, collectibles, charms, agents and keys), with each item's picture and rarity, and lets drivers search it by name. It knows nothing about accounts, wanted items, auctions or bids; those are `trading`.

## Responsibilities

- Cache the catalog in memory (ADR-0001), downloaded from a free third-party source (ByMykel/CSGO-API) and warmed when the bot starts.
- Answer searches by name, so the frontend can pick an item's exact market name for a wanted item.

Out of scope: prices, inventories, images on wanted items or auctions (a later task), and proxying or downloading images.

The catalog has **no domain layer by design** ([ADR-0005](../../../adr/0005-catalog-without-a-domain-model.md)): it is a read-through cache of the provider's data; no use case loads it, and searching is a DAO. Don't add `domain/`, aggregates, a repository or a load command to it.

## Ubiquitous language

| Term             | Meaning                                                                                                                                                                                                                                                                                                                                                                                           |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Catalog          | Every tradable CS2 item the source lists (one ByMykel file per item type), one row per market name.                                                                                                                                                                                                                                                                                               |
| Catalog row      | One item of the catalog (`CatalogRow` in `infrastructure/sources/`, primitives only): item type (shared kernel `ItemType`), market name, name, rarity (null when the item has none, like a key) and image URL; weapon, skin, wear, StatTrak and Souvenir only for skins, null otherwise; phase only for a Doppler or Gamma Doppler named with it.                                                 |
| Market hash name | The item's market name (`AWP \| Asiimov (Field-Tested)`), the one wanted items use. Unique in the catalog: the source adapter keeps the first entry of a name. A Doppler phase has its own, as CSGOEmpire names it (`★ Karambit \| Doppler (Factory New) - Ruby`), built only by the shared kernel's `PhasedItemName`; the plain name, the one Steam uses, keeps its own row.                     |
| Rarity           | The shared kernel's `ItemRarity`: `Rarity` for skins (`Consumer Grade` … `Contraband`), `CS2StickerRarity` for stickers, patches and similar, `AgentRarity` for agents, with their official CS2 names, everywhere: rows, DTOs and the HTTP response, with no keys of our own. The frontend maps the names to its colour tokens. `RARITY_ORDER` (shared kernel) ranks them from lowest to highest. |
| Catalog search   | The search rule, implemented by the DAO: every word of the text in the market name, case-insensitive, ignoring `\|`, `(` and `)`; names that start with the text first, then the rest, each alphabetical; at most a limit. The plain name of a Doppler is left out, since no auction carries it; the lookup by market name still finds it.                                                        |
| Catalog source   | The infrastructure port the cache downloads the rows through.                                                                                                                                                                                                                                                                                                                                     |

## Folders

- `application/search-catalog-items/`: the paginated search: the query (with its limits), its handler, response DTOs, the DAO port and `CatalogUnavailableError`.
- `application/list-catalog-item-wears/`: the wears that exist for one item's variant (same weapon, skin, phase, StatTrak and Souvenir) and, for a Doppler, every phase of it in every wear, for the add dialog's phase and wear pickers.
- `application/look-up-catalog-items/`: the lookup by market names that bidding's wanted items list reads through the barrel.
- `infrastructure/sources/`: the `CatalogSource` port and `CatalogRow`.
- `infrastructure/daos/`: the read-through cache, which implements the DAOs, with its two indexes (`catalog-search.index.ts`: each row's normalized words and a small cache of recent searches; `catalog-wears.index.ts`: variant → rows, best wear first, and the phases of a Doppler), rebuilt with the rows on every load so they never go stale.
- `infrastructure/`: also the ByMykel contract types (`http/bymykel/`), the source adapter that validates, de-duplicates and maps entries to rows (`gateways/`), the startup controller that warms the cache, the HTTP controller, and the route docs.
- `external/`: the ByMykel HTTP adapter, the zod schemas and the DI modules.

## Rules

- Warming never runs on the bidding path (ADR-0002): the bootstrap starts it without awaiting it. Until a download succeeds, searches answer 503 `CATALOG_UNAVAILABLE`. A failed download is logged, and the next warm-up or search starts a new one; once loaded, searches never call the network.
- Source entries the contract rejects are skipped and counted in one warning log; they never fail the load. A file that fails to download is logged and left out, the other files still load, and it stays missing until the next restart.
- ByMykel is downloaded with the fetch HTTP client, not the shared axios client ([ADR-0008](../../../adr/0008-fetch-client-for-bymykel-downloads.md)).
- No repository and no command: nothing the application decides is saved. The cache keeps its own copy of the rows and returns DTO copies, never the cached rows.
- `imageUrl` is the source's URL as is: the bot never downloads or proxies images.
- Other contexts use the catalog only through its barrel (`index.ts`). Bidding's read side (the wanted items list) consumes its lookup, so keep the barrel's contract stable; consumers are listed in the context map of `src/ARCHITECTURE.md`.
- The source's shape comes from the real file; tests use the trimmed fixture in `test/.../external/http/bymykel/__mocks__/` and never touch the network.
