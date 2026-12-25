import { STEAM_OFFER_STATE } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import { STRANGER_STEAM_ID } from "@/contexts/delivery/domain/__builders__/sale.builder";
import { DAY, LiveWorld, MINUTE, OUR_STEAM_ID } from "./__builders__/live-world.builder";
import { LOT_ID, skinLot } from "./__builders__/lots.builder";
import { buyNow, ourItems, sellerOffers, steamItem } from "./__builders__/receiving.builder";

const OTHER_ASSET = "32000000077";

let world: LiveWorld;

describe("Scam offers", () => {
    beforeEach(async () => {
        world = await LiveWorld.open();
        await buyNow(world, skinLot());
        world.market.purchases.sellerSends(LOT_ID);
    });

    afterEach(() => world.close());

    it.each([
        ["a stranger with the right item", () => ({ from: STRANGER_STEAM_ID })],
        ["the seller with an extra item", () => ({ gives: [steamItem(skinLot()), steamItem(skinLot(), OTHER_ASSET)] })],
        ["the seller with a trade hold", () => ({ escrowEndsAt: Date.now() + 15 * DAY })],
    ])("Should not accept an offer from %s", async (_, draft) => {
        const offer = sellerOffers(world, skinLot(), draft());
        await world.pass(10 * MINUTE);

        expect(offer.state).toBe(STEAM_OFFER_STATE.ACTIVE);
        expect(ourItems(world)).toEqual([]);
        expect(world.market.purchases.receipts).toEqual([]);
    });

    it("Should decline an offer that asks for one of our items and still take the right one", async () => {
        const ours = steamItem(skinLot(), OTHER_ASSET);
        world.steam.itemsOf(OUR_STEAM_ID).push(ours);
        const scam = sellerOffers(world, skinLot(), { asks: [ours] });
        const right = sellerOffers(world, skinLot());
        await world.pass(5 * MINUTE);

        expect(scam.state).toBe(STEAM_OFFER_STATE.DECLINED);
        expect(right.state).toBe(STEAM_OFFER_STATE.ACCEPTED);
        expect(ourItems(world)).toHaveLength(2);
    });
});
