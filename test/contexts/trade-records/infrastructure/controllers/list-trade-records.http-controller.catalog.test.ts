import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { HTTP_SERVER } from "@/packages/external/di/packages.identifiers";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { Rarity } from "@/contexts/shared-kernel/domain/rarity";
import { CATALOG_CACHE } from "@/contexts/catalog/external/di/catalog.identifiers";
import {
    karambitDopplerBlackPearl,
    stattrakAwpAsiimov,
} from "@/contexts/catalog/external/http/bymykel/__mocks__/skins-not-grouped.mock";
import { listTradeRecordsResponseSchema } from "@/contexts/trade-records/external/validation/list-trade-records.response-schema";
import { creditedTrade, savedLedger } from "../../application/__builders__/trade-ledger.builder";
import { startTradeRecordsApi, TRADE_RECORDS_PATH } from "./__builders__/trade-records-api.builder";

const GET = "GET";
const KNOWN_ID = 1001;
const UNKNOWN_ID = 1002;
const PHASED_ID = 1003;
const CREDITED_CENTS = 1500;
const ASIIMOV = stattrakAwpAsiimov.market_hash_name;
const PHASED_KARAMBIT = `${karambitDopplerBlackPearl.market_hash_name} - Phase 2`;
const UNKNOWN = "AWP | Not In The Catalog (Field-Tested)";

type ListedRecord = { purchaseId: number; marketHashName: string; catalog: unknown };

const ledger = () =>
    savedLedger(container, [
        creditedTrade({ purchaseId: KNOWN_ID, creditedCents: CREDITED_CENTS, marketHashName: ASIIMOV }),
        creditedTrade({ purchaseId: UNKNOWN_ID, creditedCents: CREDITED_CENTS, marketHashName: UNKNOWN }),
        creditedTrade({ purchaseId: PHASED_ID, creditedCents: CREDITED_CENTS, marketHashName: PHASED_KARAMBIT }),
    ]);

const listWith = async ({ warm }: { warm: boolean }) => {
    const api = await startTradeRecordsApi(container);
    if (warm) await container.get(CATALOG_CACHE).warmUp();
    await ledger();
    return api.send(GET, TRADE_RECORDS_PATH);
};

const listed = async (purchaseId: number, warm = true) => {
    const { items } = JSON.parse((await listWith({ warm })).body) as { items: ListedRecord[] };
    return items.find((item) => item.purchaseId === purchaseId);
};

const catalogOf = async (purchaseId: number, warm = true) => (await listed(purchaseId, warm))?.catalog;

let container: Container;

describe("ListTradeRecordsHttpController with the catalog", () => {
    beforeEach(() => {
        container = testContainer();
    });

    afterEach(async () => {
        await container.get(HTTP_SERVER).close();
    });

    it("Should give each trade the picture and the rarity of its item", async () => {
        const catalog = await catalogOf(KNOWN_ID);

        expect(catalog).toEqual({ imageUrl: stattrakAwpAsiimov.image, rarity: Rarity.COVERT });
    });

    it("Should give a Doppler sent with its phase the picture of the item, keeping the name as announced", async () => {
        const doppler = await listed(PHASED_ID);

        expect(doppler).toMatchObject({
            marketHashName: PHASED_KARAMBIT,
            catalog: { imageUrl: karambitDopplerBlackPearl.image },
        });
    });

    it("Should give null catalog details to an item the catalog doesn't know", async () => {
        const catalog = await catalogOf(UNKNOWN_ID);

        expect(catalog).toBeNull();
    });

    it("Should give null catalog details while the catalog isn't loaded", async () => {
        const catalog = await catalogOf(KNOWN_ID, false);

        expect(catalog).toBeNull();
    });

    it("Should answer a page that matches its documented schema", async () => {
        const response = await listWith({ warm: true });

        const parsed = listTradeRecordsResponseSchema.safeParse(JSON.parse(response.body));

        expect({ status: response.status, valid: parsed.success }).toEqual({ status: HttpStatus.OK, valid: true });
    });
});
