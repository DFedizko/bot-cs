import {
    appliedCharm,
    appliedSticker,
    fullItemDetails,
    itemDetails,
} from "@/contexts/shared-kernel/domain/__builders__/item-details.builder";
import { DopplerPhase } from "@/contexts/shared-kernel/domain/doppler-phase";
import { karambitDopplerBlackPearl } from "@/contexts/catalog/external/http/bymykel/__mocks__/skins-not-grouped.mock";
import { ACCOUNT_ID } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import type { TradeWithdrawalItem } from "@/contexts/delivery/infrastructure/http/csgoempire/types/trade-withdrawal";
import { TRADE_RECORDS_PATH } from "@/contexts/trade-records/infrastructure/controllers/__builders__/trade-records-api.builder";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import { TRADE_RECORD_EVENTS_DAO } from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { AUTHENTICATOR } from "@/packages/external/auth/auth.identifiers";
import { FAKE_SESSION } from "@/packages/external/auth/authenticator.fake-adapter";
import { HTTP_SERVER } from "@/packages/external/di/packages.identifiers";
import { DAY, HOUR, LiveWorld, MINUTE, OUR_STEAM_ID } from "./__builders__/live-world.builder";
import { caseLot, LOT_ID, skinLot } from "./__builders__/lots.builder";
import { buyNow, sellerSends, statusOf, steamItem } from "./__builders__/receiving.builder";
import { LISTING_PRICE, listItem, showInInventory } from "./__builders__/selling.builder";

type SentDetails = Partial<TradeWithdrawalItem>;

const NAME_ON_STEAM = karambitDopplerBlackPearl.market_hash_name;
const DESCRIBED = "trade_record.item_described";
const SENT_DETAILS: SentDetails = {
    fade_percentage: "97.50000000000000",
    blue_percentage: "62.40000000000000",
    stickers: [
        { name: appliedSticker().name, slot: 0, stickerId: 4001 },
        { name: appliedSticker().name, slot: 2, stickerId: 4001, offsetX: 0.25, offsetY: -0.5 },
    ],
    keychains: [{ name: appliedCharm().name, slot: 0, keychainId: 12 }],
};
const BAD_DETAILS = { fade_percentage: "a lot", stickers: [null, {}], keychains: 3 } as unknown as SentDetails;
const dopplerLot = () => skinLot({ marketName: `${NAME_ON_STEAM} - ${DopplerPhase.PHASE_2}`, details: SENT_DETAILS });

let world: LiveWorld;

const buyDoppler = async (): Promise<void> => {
    const lot = dopplerLot();
    await buyNow(world, lot);
    sellerSends(world, lot, { gives: [steamItem({ ...lot, marketName: NAME_ON_STEAM })] });
    await world.pass(2 * MINUTE);
};

const listDoppler = (): Promise<number> => {
    const [{ assetid }] = world.steam.itemsOf(OUR_STEAM_ID);
    showInInventory(world, String(assetid), LISTING_PRICE, dopplerLot());
    return listItem(world);
};

const tradesShown = async (): Promise<unknown> => {
    jest.spyOn(world.bot.get(AUTHENTICATOR), "authenticate").mockResolvedValue(FAKE_SESSION);
    const response = await fetch(`http://localhost:${world.bot.get(HTTP_SERVER).port()}${TRADE_RECORDS_PATH}`);
    return ((await response.json()) as { items: unknown }).items;
};

const descriptions = async () =>
    (await world.bot.get(TRADE_RECORD_EVENTS_DAO).readAll()).filter(({ eventType }) => eventType === DESCRIBED);

describe("Details of a bought item", () => {
    beforeEach(async () => {
        world = await LiveWorld.open();
    });

    afterEach(() => world.close());

    it("Should follow a Doppler from the purchase to its listing in one record with all its details", async () => {
        await buyDoppler();
        await world.pass(8 * DAY, 10 * MINUTE);
        const depositId = await listDoppler();

        expect(await tradesShown()).toEqual([
            expect.objectContaining({
                accountId: ACCOUNT_ID,
                marketHashName: dopplerLot().marketName,
                status: TradeRecordStatus.LISTED,
                purchaseId: world.market.purchases.idOf(LOT_ID),
                depositId,
                ...fullItemDetails(),
                catalog: expect.objectContaining({ imageUrl: karambitDopplerBlackPearl.image }),
            }),
        ]);
    });

    it("Should describe the item once when the marketplace announces the purchase again after a restart", async () => {
        await buyNow(world, dopplerLot());
        world.market.purchases.sellerSends(LOT_ID);
        await world.pass(MINUTE);
        await world.restart();
        await world.pass(MINUTE);

        expect(await descriptions()).toHaveLength(1);
    });

    it("Should describe from the history a purchase it never saw sent", async () => {
        await buyNow(world, dopplerLot());
        world.market.purchases.completes(LOT_ID);
        await world.restart(HOUR);
        await world.pass(20 * MINUTE);

        expect(await world.recordOf(LOT_ID)).toMatchObject(fullItemDetails());
    });

    it("Should receive an item sent with bad details, without them", async () => {
        const lot = skinLot({ details: BAD_DETAILS });
        await buyNow(world, lot);
        sellerSends(world, lot);
        await world.pass(2 * MINUTE);

        expect(await world.recordOf(LOT_ID)).toMatchObject({
            status: TradeRecordStatus.TRADE_LOCKED,
            ...itemDetails(),
        });
    });

    it("Should receive a case without describing it", async () => {
        await buyNow(world, caseLot());
        sellerSends(world, caseLot());
        await world.pass(2 * MINUTE);

        expect(await statusOf(world, caseLot())).toBe(TradeRecordStatus.TRADE_LOCKED);
        expect(await descriptions()).toEqual([]);
    });
});
