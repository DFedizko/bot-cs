import { SALE_ALERT, SALE_LOG_EVENTS } from "@/contexts/delivery/application/sale.log-events";
import { Sale } from "@/contexts/delivery/domain/sale-offer/sale";
import { ACCOUNT_ID } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import {
    BUYER_STEAM_ID,
    STRANGER_STEAM_ID,
    STRANGER_TRADE_URL,
} from "@/contexts/delivery/domain/__builders__/sale.builder";
import { STEAM_OFFER_STATE } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import type { CsgAccountFake } from "@/contexts/trading/shared/external/csgoempire/market/csg-account.fake";
import { CsgDepositsFake } from "@/contexts/trading/shared/external/csgoempire/market/csg-deposits.fake";
import { LiveWorld, MINUTE, SECOND } from "./__builders__/live-world.builder";
import { listItem, offeredAssets, ownItem, SALE_TIME, sentOffers, SOLD_ASSET } from "./__builders__/selling.builder";

const { ACTIVE, CANCELED } = STEAM_OFFER_STATE;
const BALANCE = 10_000;

let world: LiveWorld;
let anotherBuyer: CsgAccountFake;

const lastSale = () => world.market.deposits.salesOf(world.account).at(-1)!;
const offerStates = () => sentOffers(world).map(({ state }) => state);
const saleAlerts = () => world.alerts().filter(({ fields }) => fields.alert === SALE_ALERT);
const listAndSell = async (buyer: CsgAccountFake): Promise<void> => {
    const id = await listItem(world);
    await world.pass(MINUTE);
    world.market.deposits.buyerBuys(id, buyer);
};
const missTheDeadline = async (): Promise<void> => {
    const { deadline } = lastSale();
    await world.pass(deadline - 2 * MINUTE - Date.now(), MINUTE);
    await world.pass(deadline - Date.now() + CsgDepositsFake.PENALTY_DELAY_MS + SECOND);
};
const supportCancels = async (): Promise<void> => {
    world.market.deposits.supportCancels(lastSale().id);
    await world.pass(MINUTE);
};
const cancelLastOffer = async (): Promise<void> => {
    world.steam.settle(sentOffers(world).at(-1)!, CANCELED);
    await world.pass(MINUTE);
};
const expectOneNewOfferTo = (steamId: string): void => {
    expect(offerStates()).toEqual([CANCELED, ACTIVE]);
    expect(offeredAssets(world).at(-1)).toEqual({ to: steamId, gives: [SOLD_ASSET], asks: [] });
    expect(sentOffers(world).at(-1)!.createdAt).toBeLessThan(lastSale().deadline - Sale.SEND_MARGIN_MS);
};

describe("Item listed again after a cancelled sale", () => {
    beforeEach(async () => {
        world = await LiveWorld.open();
        world.market.deposits.unacceptedEnding = "penalized";
        const stranger = { name: "another-buyer", steamId: STRANGER_STEAM_ID, tradeUrl: STRANGER_TRADE_URL };
        anotherBuyer = world.market.join({ ...stranger, id: ACCOUNT_ID + 2, balance: BALANCE });
        ownItem(world);
        await listAndSell(world.buyer);
        await world.pass(SALE_TIME);
    });

    afterEach(() => world.close());

    describe("When the bot cancelled the first offer at the deadline", () => {
        beforeEach(async () => {
            await missTheDeadline();
            await supportCancels();
        });

        it("Should send one offer to another buyer minutes later", async () => {
            await listAndSell(anotherBuyer);
            await world.pass(SALE_TIME);

            expectOneNewOfferTo(STRANGER_STEAM_ID);
        });

        it("Should send one offer to the same buyer minutes later", async () => {
            await listAndSell(world.buyer);
            await world.pass(SALE_TIME);

            expectOneNewOfferTo(BUYER_STEAM_ID);
        });

        it("Should keep the one offer, with no alert, when the bot restarts after sending it", async () => {
            await listAndSell(anotherBuyer);
            await world.pass(SALE_TIME);
            await world.restart();
            await world.pass(SALE_TIME);

            expectOneNewOfferTo(STRANGER_STEAM_ID);
            expect(saleAlerts()).toEqual([]);
        });

        it("Should send one offer, with no alert, when the item is sold while the bot restarts", async () => {
            await listAndSell(anotherBuyer);
            await world.restart(MINUTE);
            await world.pass(SALE_TIME);

            expectOneNewOfferTo(STRANGER_STEAM_ID);
            expect(saleAlerts()).toEqual([]);
        });

        it("Should not blame the first offer when the bot restarts while the second sale is confirming", async () => {
            await listAndSell(anotherBuyer);
            await world.restart();
            await world.pass(SALE_TIME);

            expectOneNewOfferTo(STRANGER_STEAM_ID);
            expect(saleAlerts()).toEqual([]);
        });

        it("Should alert and send nothing more when someone cancels the second offer", async () => {
            await listAndSell(anotherBuyer);
            await world.pass(SALE_TIME);
            await cancelLastOffer();

            expect(world.events(SALE_LOG_EVENTS.CANCELLED_BY_UNKNOWN)).toHaveLength(1);
            expect(offerStates()).toEqual([CANCELED, CANCELED]);
        });

        it("Should still send nothing after a restart when someone cancelled the second offer", async () => {
            await listAndSell(anotherBuyer);
            await world.pass(SALE_TIME);
            await cancelLastOffer();
            await world.restart();
            await world.pass(SALE_TIME);

            expect(world.events(SALE_LOG_EVENTS.CANCELLED_BY_UNKNOWN)).toHaveLength(1);
            expect(offerStates()).toEqual([CANCELED, CANCELED]);
        });
    });

    it("Should send one offer to another buyer when the owner cancelled the first one by hand", async () => {
        await cancelLastOffer();
        await missTheDeadline();
        await supportCancels();
        await listAndSell(anotherBuyer);
        await world.pass(SALE_TIME);

        expectOneNewOfferTo(STRANGER_STEAM_ID);
    });
});
