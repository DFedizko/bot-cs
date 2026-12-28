import {
    STEAM_TEXTS,
    steamItemServerDown,
    steamNewDevice,
    steamNoConnection,
    steamNotLoggedIn,
    steamRateLimited,
    steamSocketClosed,
    steamTargetCannotTrade,
    steamTradeBan,
} from "@/contexts/delivery/external/steam/network/__mocks__/steam-errors.mock";
import { DELIVERY_LOG_EVENTS } from "@/contexts/delivery/application/delivery.log-events";
import type { Lot } from "@/contexts/trading/shared/external/csgoempire/market/csg-auctions.fake";
import { DAY, HOUR, LiveWorld, MINUTE } from "./__builders__/live-world.builder";
import { caseLot, LOT_ID, skinLot } from "./__builders__/lots.builder";
import { buyNow, ourItems, sellerSends, steamItem } from "./__builders__/receiving.builder";

const ACCEPT = /^accept$/;
const SWAPPED = "32000000099";
const REFUSED_TEXT = "Steam would not let this account finish the trade.";
const { SELLER_BANNED, ACCEPT_REFUSED, DISPUTED } = DELIVERY_LOG_EVENTS;
const MS_IN_SECOND = 1_000;
const secondCase = () => caseLot({ depositId: LOT_ID + 1, assetId: "32000000002" });

let world: LiveWorld;

const accepts = () => world.steam.calls.filter((step) => step === "accept").length;
const alertNames = () => world.alerts().map(({ event }) => event);
const alertFields = (lot: Lot) => {
    const tradeId = world.market.purchases.idOf(lot.depositId);
    const { metadata } = world.market.purchases.tradeFor(world.account, tradeId)!;
    const deadline = new Date(metadata.expires_at * MS_IN_SECOND).toISOString();
    return { accountId: world.account.id, tradeId, itemName: lot.marketName, deadline };
};

describe("An accept that Steam refuses", () => {
    beforeEach(async () => {
        world = await LiveWorld.open();
    });

    afterEach(() => world.close());

    describe("When the seller has a trade ban", () => {
        it("Should accept once and alert once with the seller and the deadline", async () => {
            await buyNow(world, skinLot());
            world.steam.failures.failFor(DAY, ACCEPT, steamTradeBan());
            sellerSends(world, skinLot());
            await world.pass(10 * MINUTE);

            expect(accepts()).toBe(1);
            expect(world.alerts()).toEqual([
                expect.objectContaining({
                    level: "error",
                    event: SELLER_BANNED,
                    fields: expect.objectContaining({
                        ...alertFields(skinLot()),
                        sellerSteamId: skinLot().sellerSteamId,
                    }),
                }),
            ]);
        });

        it.each([
            { item: "a skin", lot: skinLot(), sent: skinLot().assetId },
            { item: "a swapped, identical case", lot: caseLot(), sent: SWAPPED },
        ])("Should dispute $item at the usual time", async ({ lot, sent }) => {
            await buyNow(world, lot);
            world.steam.failures.failFor(DAY, ACCEPT, steamTradeBan());
            sellerSends(world, lot, { gives: [steamItem(lot, sent)] });
            await world.pass(20 * MINUTE);
            const early = [...world.market.purchases.disputes];
            await world.pass(HOUR);

            expect(early).toEqual([]);
            expect(world.market.purchases.disputes).toEqual([world.market.purchases.idOf(LOT_ID)]);
            expect([accepts(), alertNames()]).toEqual([1, [SELLER_BANNED, DISPUTED]]);
        });

        it("Should alert and dispute once for each of two identical copies", async () => {
            await buyNow(world, caseLot(), secondCase());
            world.steam.failures.failFor(DAY, ACCEPT, steamTradeBan());
            sellerSends(world, caseLot());
            sellerSends(world, secondCase(), { gives: [steamItem(caseLot(), SWAPPED)] });
            await world.pass(HOUR);

            expect([accepts(), world.events(SELLER_BANNED).length]).toEqual([2, 2]);
            expect(world.market.purchases.disputes).toHaveLength(2);
        });

        it("Should not dispute when the item arrived after all", async () => {
            await buyNow(world, skinLot());
            world.steam.failures.failFor(MINUTE, ACCEPT, steamTradeBan());
            const offer = sellerSends(world, skinLot());
            await world.pass(5 * MINUTE);
            world.steam.accept(offer);
            await world.pass(HOUR);

            expect(world.market.purchases.disputes).toEqual([]);
        });
    });

    describe("When Steam keeps refusing for a reason we do not know", () => {
        it.each([
            { reason: "an unknown text", error: () => new Error(REFUSED_TEXT), steamMessage: REFUSED_TEXT },
            { reason: "a new device", error: steamNewDevice, steamMessage: STEAM_TEXTS.newDevice },
            {
                reason: "a seller who cannot trade",
                error: steamTargetCannotTrade,
                steamMessage: STEAM_TEXTS.targetCannotTrade,
            },
            {
                reason: "a text that only sounds like a ban",
                error: () => new Error(STEAM_TEXTS.tradeBan),
                steamMessage: STEAM_TEXTS.tradeBan,
            },
        ])("Should alert once, keep trying and dispute as usual for $reason", async ({ error, steamMessage }) => {
            await buyNow(world, skinLot());
            world.steam.failures.failFor(DAY, ACCEPT, error());
            sellerSends(world, skinLot());
            await world.pass(10 * MINUTE);
            const [alert] = world.alerts();
            const expected = { ...alertFields(skinLot()), steamMessage };
            await world.pass(HOUR);

            expect(alert).toMatchObject({ level: "error", event: ACCEPT_REFUSED, fields: expected });
            expect(accepts()).toBeGreaterThan(10);
            expect(world.market.purchases.disputes).toHaveLength(1);
            expect(alertNames()).toEqual([ACCEPT_REFUSED, DISPUTED]);
        });

        it("Should alert nothing when the third try works", async () => {
            await buyNow(world, skinLot());
            world.steam.failures.failNext(ACCEPT, new Error(REFUSED_TEXT), 2);
            sellerSends(world, skinLot());
            await world.pass(HOUR);

            expect([ourItems(world).length, world.alerts()]).toEqual([1, []]);
        });

        it("Should not count the temporary errors in between", async () => {
            await buyNow(world, skinLot());
            world.steam.failures.failNext(ACCEPT, new Error(REFUSED_TEXT), 2);
            world.steam.failures.failNext(ACCEPT, steamItemServerDown(), 2);
            sellerSends(world, skinLot());
            await world.pass(HOUR);

            expect([ourItems(world).length, world.alerts()]).toEqual([1, []]);
        });
    });

    it.each([
        { reason: "limits the requests", error: steamRateLimited },
        { reason: "loses the connection", error: steamNoConnection },
        { reason: "closes the socket", error: steamSocketClosed },
        { reason: "ends the session", error: steamNotLoggedIn },
        { reason: "has its item server down", error: steamItemServerDown },
    ])("Should not say that the accept is refused when Steam only $reason", async ({ error }) => {
        await buyNow(world, skinLot());
        world.steam.failures.failFor(15 * MINUTE, ACCEPT, error());
        sellerSends(world, skinLot());
        await world.pass(HOUR);

        expect([ourItems(world).length, world.alerts()]).toEqual([1, []]);
    });
});
