import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { WantedItem, type WantedItemPrimitives } from "@/contexts/trading/bidding/domain/wanted-item/wanted-item";
import {
    CATALOG_DETAILS_GATEWAY,
    WANTED_ITEM_REPO_DAO_IMPL,
    WANTED_ITEMS_DAO,
} from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { Rarity } from "@/contexts/shared-kernel/domain/rarity";
import {
    WANTED_ITEMS_SORT_FIELDS,
    type WantedItemsFilters,
} from "@/contexts/trading/bidding/application/list-wanted-items/list-wanted-items.query";
import {
    ACCOUNT_ID,
    catalogDetails,
    OTHER_ACCOUNT_ID,
    wantedItemPrimitives,
} from "./__mocks__/wanted-item-primitives.mock";
import { CatalogDetailsGatewayFakeAdapter } from "../../infrastructure/gateways/catalog-details.gateway.fake-adapter";

const SAFETY_NET = "AK-47 | Safety Net (Minimal Wear)";
const STATTRAK_SAFETY_NET = "StatTrak™ AK-47 | Safety Net (Field-Tested)";
const DRAGON_KING = "M4A4 | 龍王 (Dragon King) (Field-Tested)";
const MUERTOS = "Sticker | DÍA de Muertos";
const MUSIC_KIT = "Music Kit | Daniel Sadowski, Crimson Assault";
const EVERY_NAME = [SAFETY_NET, STATTRAK_SAFETY_NET, DRAGON_KING, MUERTOS, MUSIC_KIT];
const NEWEST_FIRST = { field: "addedAt", order: "desc" } as const;
const BY_NAME = { field: "name", order: "asc" } as const;
const FIRST_PAGE = { page: 1, pageSize: 10 };
const SECOND_OF_ONE = { page: 2, pageSize: 1 };

const putAll = (container: Container, records: WantedItemPrimitives[]) =>
    records.reduce(
        (saved, record) =>
            saved.then(() => container.get(WANTED_ITEM_REPO_DAO_IMPL).save(WantedItem.fromPrimitives(record))),
        Promise.resolve(),
    );

const putNames = (container: Container, names = EVERY_NAME) =>
    putAll(
        container,
        names.map((name) => wantedItemPrimitives({ name })),
    );

const listOf = (container: Container, filters: WantedItemsFilters, criteria = {}, pagination = FIRST_PAGE) =>
    container
        .get(WANTED_ITEMS_DAO)
        .list({ accountId: ACCOUNT_ID, sort: NEWEST_FIRST, filters, ...criteria }, pagination);

const namesOf = ({ items }: { items: { name: string }[] }) => items.map(({ name }) => name);

let container: Container;

describe("WantedItemsDaoDrizzle filter", () => {
    beforeEach(() => {
        container = testContainer();
        container.rebind(CATALOG_DETAILS_GATEWAY).toConstantValue(new CatalogDetailsGatewayFakeAdapter());
    });

    it.each([
        ["safety ak", [STATTRAK_SAFETY_NET, SAFETY_NET]],
        ["STATTRAK™", [STATTRAK_SAFETY_NET]],
        ["field (龍王", [DRAGON_KING]],
        ["día", [MUERTOS]],
        ["ak%net", []],
        ["ak_47", []],
        ["safety m4a4", []],
    ])("Should list the items whose name holds every word of %p", async (q, expected) => {
        await putNames(container);

        const page = await listOf(container, { q });

        expect(namesOf(page)).toEqual(expected);
    });

    it("Should list only the wanted items among the asked names", async () => {
        await putNames(container);

        const page = await listOf(container, { names: [MUSIC_KIT, SAFETY_NET, "Kilowatt Case"] });

        expect(namesOf(page)).toEqual([MUSIC_KIT, SAFETY_NET]);
    });

    it("Should compare the asked names exactly", async () => {
        await putNames(container);

        const page = await listOf(container, { names: [SAFETY_NET.toLowerCase(), "AK-47%"] });

        expect(namesOf(page)).toEqual([]);
    });

    it("Should combine the text, the names and the enabled state", async () => {
        await putAll(container, [
            wantedItemPrimitives({ name: SAFETY_NET, enabled: false }),
            wantedItemPrimitives({ name: STATTRAK_SAFETY_NET, enabled: true }),
            wantedItemPrimitives({ name: MUERTOS, enabled: false }),
        ]);

        const page = await listOf(container, {
            q: "safety",
            names: [SAFETY_NET, STATTRAK_SAFETY_NET, MUERTOS],
            enabled: false,
        });

        expect(namesOf(page)).toEqual([SAFETY_NET]);
    });

    it.each([...WANTED_ITEMS_SORT_FIELDS])("Should filter by text when it sorts by %s", async (field) => {
        await putNames(container);

        const page = await listOf(container, { q: "safety" }, { sort: { field, order: "desc" } });

        expect({ names: namesOf(page).toSorted(), total: page.total }).toEqual({
            names: [SAFETY_NET, STATTRAK_SAFETY_NET],
            total: 2,
        });
    });

    it("Should keep the rarity order among the matches", async () => {
        container.rebind(CATALOG_DETAILS_GATEWAY).toConstantValue(
            new CatalogDetailsGatewayFakeAdapter(
                new Map([
                    [SAFETY_NET, catalogDetails({ rarity: Rarity.COVERT })],
                    [STATTRAK_SAFETY_NET, catalogDetails({ rarity: Rarity.CLASSIFIED })],
                ]),
            ),
        );
        await putNames(container);

        const page = await listOf(container, { q: "safety" }, { sort: { field: "rarity", order: "desc" } });

        expect(namesOf(page)).toEqual([SAFETY_NET, STATTRAK_SAFETY_NET]);
    });

    it("Should page through the matches and count every one of them", async () => {
        await putNames(container);

        const page = await listOf(container, { q: "safety" }, { sort: BY_NAME }, SECOND_OF_ONE);

        expect({ names: namesOf(page), total: page.total }).toEqual({ names: [STATTRAK_SAFETY_NET], total: 2 });
    });

    it("Should count the whole list whatever the text and the names", async () => {
        await putNames(container);

        const page = await listOf(container, { q: "safety", names: [SAFETY_NET] });

        expect(page.counts).toEqual({ all: EVERY_NAME.length, enabled: EVERY_NAME.length, disabled: 0 });
    });

    it("Should not match the items of another account", async () => {
        await putAll(container, [wantedItemPrimitives({ name: SAFETY_NET, accountId: OTHER_ACCOUNT_ID })]);

        const pages = await Promise.all([
            listOf(container, { q: "safety" }),
            listOf(container, { names: [SAFETY_NET] }),
        ]);

        expect(pages.map(namesOf)).toEqual([[], []]);
    });
});
