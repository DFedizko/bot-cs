import { MARKET_NAME } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { STRANGER_STEAM_ID } from "@/contexts/delivery/domain/__builders__/sale.builder";
import { STEAM_OFFER_STATE } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import { PURCHASE_ENDINGS } from "@/contexts/trading/shared/external/csgoempire/market/__mocks__/csg-endings.mock";
import type { CsgEvent } from "@/contexts/trading/shared/external/csgoempire/market/csg-socket.fake";
import { HOUR, LiveWorld, MINUTE, SECOND } from "./__builders__/live-world.builder";
import { LOT_ID, LOT_PRICE, skinLot } from "./__builders__/lots.builder";
import { buyNow, ourItems, sellerOffers, sellerSends, statusOf, steamItem } from "./__builders__/receiving.builder";

type Arrange = (held: CsgEvent[]) => CsgEvent[];

const { ACCEPTED, ACTIVE } = STEAM_OFFER_STATE;
const { CANCELLED, RECEIVING, TRADE_LOCKED } = TradeRecordStatus;
const FREE = { total: 10_000, reserved: 0 };
const PAID = { total: 10_000 - LOT_PRICE, reserved: 0 };
const UNRELATED_OFFERS = 5;
const ARRIVALS: [string, Arrange][] = [
    ["in order", (held) => held],
    ["twice", (held) => [...held, ...held]],
    ["in the opposite order", (held) => held.toReversed()],
    ["twice and in the opposite order", (held) => [...held, ...held].toReversed()],
];

let world: LiveWorld;

const arriveLate = async (act: () => void, arrange: Arrange): Promise<void> => {
    world.account.socket.holdEvents();
    act();
    await world.pass(MINUTE);
    world.account.socket.releaseEvents(arrange);
    await world.pass(MINUTE);
};
const strangersOffer = (assetId: string) =>
    sellerOffers(world, skinLot(), { from: STRANGER_STEAM_ID, gives: [steamItem(skinLot(), assetId)] });

describe("Purchase statuses seen in production", () => {
    describe("Purchase that starts as Processing (201)", () => {
        beforeEach(async () => {
            world = await LiveWorld.open();
            world.market.purchases.startsProcessing = true;
            await buyNow(world, skinLot());
        });

        afterEach(() => world.close());

        it("Should keep the coins and accept nothing while it is still Processing", async () => {
            const unrelated = strangersOffer("35000000001");
            await world.pass(4 * MINUTE);

            expect(await world.availableCoins()).toBe(PAID.total);
            expect(unrelated.state).toBe(ACTIVE);
            expect([world.market.purchases.disputes, world.alerts()]).toEqual([[], []]);
        });

        it("Should keep the coins of a purchase still Processing after a restart", async () => {
            await world.restart(MINUTE);
            await world.pass(MINUTE);

            expect(await world.availableCoins()).toBe(PAID.total);
        });

        it("Should receive the item once and pay once, from Processing to the end", async () => {
            await world.pass(10 * SECOND);
            world.market.purchases.sellerConfirms(LOT_ID);
            await world.pass(MINUTE);
            const offer = sellerSends(world, skinLot());
            await world.pass(2 * MINUTE);

            expect(offer.state).toBe(ACCEPTED);
            expect(ourItems(world)).toEqual([MARKET_NAME]);
            expect(world.market.purchases.receipts).toHaveLength(1);
            expect(await statusOf(world, skinLot())).toBe(TRADE_LOCKED);
            expect(await world.coins()).toEqual(PAID);
            expect(world.alerts()).toEqual([]);
        });

        it.each(ARRIVALS)("Should receive the item once when its messages come late and %s", async (_, arrange) => {
            const offer = sellerOffers(world, skinLot());
            await arriveLate(() => {
                world.market.purchases.sellerConfirms(LOT_ID);
                world.market.purchases.sellerSends(LOT_ID);
            }, arrange);
            expect(await world.coins()).toEqual(PAID);
            await world.pass(15 * MINUTE);

            expect(offer.state).toBe(ACCEPTED);
            expect(ourItems(world)).toEqual([MARKET_NAME]);
            expect(world.market.purchases.receipts).toHaveLength(1);
            expect(await statusOf(world, skinLot())).toBe(TRADE_LOCKED);
        });

        it.each(ARRIVALS)(
            "Should free the coins once when the seller fails, with late messages %s",
            async (_, arrange) => {
                await arriveLate(() => {
                    world.market.purchases.sellerConfirms(LOT_ID);
                    world.market.purchases.fails(LOT_ID, PURCHASE_ENDINGS.sellerFailed);
                }, arrange);
                expect(await world.coins()).toEqual(FREE);
                await world.pass(15 * MINUTE);

                expect(await statusOf(world, skinLot())).toBe(CANCELLED);
            },
        );
    });

    describe("Endings of a purchase, seen in production", () => {
        beforeEach(async () => {
            world = await LiveWorld.open();
            await buyNow(world, skinLot());
        });

        afterEach(() => world.close());

        it("Should not accept the offer of a seller who sends after the purchase failed", async () => {
            world.market.purchases.fails(LOT_ID, PURCHASE_ENDINGS.sellerFailed);
            await world.pass(MINUTE);
            const late = sellerOffers(world, skinLot());
            expect(await world.coins()).toEqual(FREE);
            await world.pass(HOUR, 10 * SECOND);

            expect(late.state).toBe(ACTIVE);
        });

        it("Should stop waiting and free the coins once when it was never sent", async () => {
            world.market.purchases.sellerSends(LOT_ID);
            await world.pass(HOUR, 10 * SECOND);
            world.market.purchases.fails(LOT_ID, PURCHASE_ENDINGS.neverSent);
            world.market.purchases.repeatEndings(world.account);
            await world.pass(MINUTE);
            world.market.purchases.repeatEndings(world.account);
            await world.pass(MINUTE);

            expect(world.market.purchases.disputes).toHaveLength(1);
            expect(await statusOf(world, skinLot())).toBe(CANCELLED);
            expect(await world.coins()).toEqual(FREE);
        });

        it("Should count the coins once when the automation finishes it and says so again and again", async () => {
            const offer = sellerSends(world, skinLot());
            await world.pass(2 * MINUTE);
            world.market.purchases.completes(LOT_ID, PURCHASE_ENDINGS.byAutomation);
            world.market.purchases.repeatEndings(world.account);
            world.market.purchases.repeatEndings(world.account);
            await world.pass(MINUTE);

            expect(offer.state).toBe(ACCEPTED);
            expect(ourItems(world)).toHaveLength(1);
            expect(await statusOf(world, skinLot())).toBe(TRADE_LOCKED);
            expect(await world.coins()).toEqual(PAID);
            expect(world.alerts()).toEqual([]);
        });

        it("Should accept only the seller's offer among unrelated ones that stay in the list", async () => {
            const unrelated = Array.from({ length: UNRELATED_OFFERS }, (_, index) =>
                strangersOffer(`3500000000${index}`),
            );
            world.market.purchases.sellerSends(LOT_ID);
            await world.pass(5 * MINUTE);
            expect(await statusOf(world, skinLot())).toBe(RECEIVING);
            const offer = sellerOffers(world, skinLot());
            await world.pass(2 * MINUTE);

            expect(offer.state).toBe(ACCEPTED);
            expect(unrelated.map(({ state }) => state)).toEqual(unrelated.map(() => ACTIVE));
            expect(ourItems(world)).toEqual([MARKET_NAME]);
            expect(world.market.purchases.disputes).toEqual([]);
        });
    });
});
