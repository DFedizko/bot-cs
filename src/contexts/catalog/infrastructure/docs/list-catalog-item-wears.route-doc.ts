import type { HttpRouteDoc } from "@/packages/infrastructure/http/docs/http-route.doc";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { HttpErrorResponseDocs } from "@/packages/infrastructure/http/docs/http-error.response-docs";
import type { Validator } from "@/packages/infrastructure/validation/validator";
import { DopplerPhase } from "@/contexts/shared-kernel/domain/doppler-phase";
import { WearName } from "@/contexts/shared-kernel/domain/wear-name";
import type { ListCatalogItemWearsResponse } from "../../application/list-catalog-item-wears/list-catalog-item-wears.response";
import { CATALOG_TAG } from "./catalog.tag";
import { CATALOG_ITEM_EXAMPLE, DOPPLER_ITEM_EXAMPLE } from "./catalog-item.example";
import { CATALOG_UNAVAILABLE, MARKET_HASH_NAME_MISSING, MARKET_HASH_NAME_TOO_LONG } from "./catalog.error-examples";

const asiimovIn = (wear: WearName) => ({
    ...CATALOG_ITEM_EXAMPLE,
    marketHashName: `AWP | Asiimov (${wear})`,
    wear,
});

export const CATALOG_ITEM_WEARS_FOUND: ListCatalogItemWearsResponse = {
    items: [WearName.FIELD_TESTED, WearName.WELL_WORN, WearName.BATTLE_SCARRED].map(asiimovIn),
    phases: [],
};

const rubyIn = (wear: WearName) => ({
    ...DOPPLER_ITEM_EXAMPLE,
    marketHashName: `★ Karambit | Doppler (${wear}) - ${DopplerPhase.RUBY}`,
    name: `★ Karambit | Doppler (${wear})`,
    wear,
});

const sapphireIn = (wear: WearName) => ({
    ...rubyIn(wear),
    marketHashName: `★ Karambit | Doppler (${wear}) - ${DopplerPhase.SAPPHIRE}`,
    phase: DopplerPhase.SAPPHIRE,
});

const DOPPLER_WEARS = [WearName.FACTORY_NEW, WearName.MINIMAL_WEAR];

export const DOPPLER_PHASES_FOUND: ListCatalogItemWearsResponse = {
    items: DOPPLER_WEARS.map(rubyIn),
    phases: [...DOPPLER_WEARS.map(rubyIn), ...DOPPLER_WEARS.map(sapphireIn)],
};

export const listCatalogItemWearsDoc = (body: Validator<unknown>): HttpRouteDoc => ({
    summary: "List the wears of a catalog item",
    description:
        "Lists every wear that exists of the item's skin in the same version (same weapon and skin, same StatTrak™ and Souvenir, same phase), the item included, from Factory New to Battle-Scarred, with each one's market name, picture and rarity. For a Doppler or Gamma Doppler, `phases` also lists every phase in every wear, so several can be wanted at once. An item without wear, or a market name the catalog doesn't know, has none. The catalog loads when the bot starts; until it is loaded the route answers 503.",
    tags: [CATALOG_TAG],
    responses: [
        {
            status: HttpStatus.OK,
            description: "The wears of the item, from the best to the worst",
            body,
            examples: {
                asiimov: { summary: "The wears of an AWP Asiimov", value: CATALOG_ITEM_WEARS_FOUND },
                doppler: {
                    summary: "The wears of a Karambit Doppler Ruby and its phases",
                    value: DOPPLER_PHASES_FOUND,
                },
                vanilla: { summary: "An item without wear", value: { items: [], phases: [] } },
            },
        },
        HttpErrorResponseDocs.badQuery(MARKET_HASH_NAME_MISSING, MARKET_HASH_NAME_TOO_LONG),
        HttpErrorResponseDocs.serviceUnavailable(CATALOG_UNAVAILABLE),
        HttpErrorResponseDocs.internalError(),
    ],
});
