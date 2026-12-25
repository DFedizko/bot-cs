import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import { STEAM_OFFER_STATE } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import { CASE_NAME, MARKET_NAME } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { HOUR, LiveWorld, MINUTE } from "./__builders__/live-world.builder";
import { caseLot, LOT_ID, skinLot } from "./__builders__/lots.builder";
import { buyNow, ourItems, sellerSends, statusOf, steamItem } from "./__builders__/receiving.builder";

const DISPUTE_LOST = "[Trading Automation] Trade is disputed and no trade offer was sent by seller to buyer";
const SWAPPED = "32000000099";
const SECOND_SWAPPED = "32000000098";
const secondCase = () => caseLot({ depositId: LOT_ID + 1, assetId: "32000000002" });

let world: LiveWorld;

describe("Received purchase", () => {
    beforeEach(async () => {
        world = await LiveWorld.open();
    });

    afterEach(() => world.close());

    it("Should accept the seller's offer, tell the marketplace and lock the item", async () => {
        await buyNow(world, skinLot());
        const offer = sellerSends(world, skinLot());
        await world.pass(2 * MINUTE);

        expect(offer.state).toBe(STEAM_OFFER_STATE.ACCEPTED);
        expect(ourItems(world)).toEqual([MARKET_NAME]);
        expect(world.market.purchases.receipts).toHaveLength(1);
        expect(await statusOf(world, skinLot())).toBe(TradeRecordStatus.TRADE_LOCKED);
    });

    it("Should receive another copy of a case", async () => {
        await buyNow(world, caseLot());
        sellerSends(world, caseLot(), { gives: [steamItem(caseLot(), SWAPPED)] });
        await world.pass(2 * MINUTE);

        expect(ourItems(world)).toEqual([CASE_NAME]);
        expect(await statusOf(world, caseLot())).toBe(TradeRecordStatus.TRADE_LOCKED);
    });

    it("Should receive two swapped cases from one seller and dispute neither", async () => {
        await buyNow(world, caseLot(), secondCase());
        sellerSends(world, caseLot(), { gives: [steamItem(caseLot(), SWAPPED)] });
        sellerSends(world, secondCase(), { gives: [steamItem(caseLot(), SECOND_SWAPPED)] });
        await world.pass(HOUR);

        expect(ourItems(world)).toEqual([CASE_NAME, CASE_NAME]);
        expect(world.market.purchases.disputes).toEqual([]);
        expect(await Promise.all([caseLot(), secondCase()].map((lot) => statusOf(world, lot)))).toEqual([
            TradeRecordStatus.TRADE_LOCKED,
            TradeRecordStatus.TRADE_LOCKED,
        ]);
    });

    it("Should refuse a swapped skin and dispute the purchase", async () => {
        await buyNow(world, skinLot());
        const offer = sellerSends(world, skinLot(), { gives: [steamItem(skinLot(), SWAPPED)] });
        await world.pass(HOUR);

        expect(offer.state).toBe(STEAM_OFFER_STATE.ACTIVE);
        expect(world.market.purchases.disputes).toEqual([world.market.purchases.idOf(LOT_ID)]);
    });

    it("Should dispute a purchase its seller never sends and get the coins back", async () => {
        await buyNow(world, skinLot());
        world.market.purchases.sellerSends(LOT_ID);
        await world.pass(HOUR);

        world.market.purchases.fails(LOT_ID, DISPUTE_LOST);
        await world.pass(MINUTE);

        expect(world.market.purchases.disputes).toHaveLength(1);
        expect(await statusOf(world, skinLot())).toBe(TradeRecordStatus.CANCELLED);
        expect(await world.coins()).toEqual({ total: 10_000, reserved: 0 });
    });

    it("Should accept the second offer of a seller who cancelled the first one", async () => {
        await buyNow(world, skinLot());
        const { CANCELED, ACCEPTED } = STEAM_OFFER_STATE;
        const first = sellerSends(world, skinLot());
        world.steam.settle(first, CANCELED);
        await world.pass(2 * MINUTE);
        const second = sellerSends(world, skinLot());
        await world.pass(2 * MINUTE);

        expect([first.state, second.state]).toEqual([CANCELED, ACCEPTED]);
        expect(world.market.purchases.disputes).toEqual([]);
    });
});
