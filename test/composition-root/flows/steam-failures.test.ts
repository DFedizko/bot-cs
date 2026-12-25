import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import {
    STEAM_TEXTS,
    steamItemServerDown,
    steamNewDevice,
    steamNoConnection,
    steamRateLimited,
    steamSocketClosed,
    steamTargetCannotTrade,
    steamTradeBan,
} from "@/contexts/delivery/external/steam/network/__mocks__/steam-errors.mock";
import {
    replyLost,
    serverError,
} from "@/contexts/trading/shared/external/csgoempire/market/__mocks__/csg-failures.mock";
import { DELIVERY_LOG_EVENTS } from "@/contexts/delivery/application/delivery.log-events";
import { DAY, HOUR, LiveWorld, MINUTE, OUR_STEAM_ID, SECOND } from "./__builders__/live-world.builder";
import { caseLot, LOT_ID, skinLot } from "./__builders__/lots.builder";
import { buyNow, ourItems, sellerOffers, sellerSends, statusOf, steamItem } from "./__builders__/receiving.builder";

const ACCEPT = /^accept$/;
const ANY_STEP = /./;
const SWAPPED = "32000000099";
const secondCase = () => caseLot({ depositId: LOT_ID + 1, assetId: "32000000002" });

let world: LiveWorld;

const accepts = () => world.steam.calls.filter((step) => step === "accept").length;
const expectReceivedOnce = async () => {
    expect(ourItems(world)).toHaveLength(1);
    expect(world.market.purchases.receipts).toHaveLength(1);
    expect(world.market.purchases.disputes).toEqual([]);
    expect(await statusOf(world, skinLot())).toBe(TradeRecordStatus.TRADE_LOCKED);
};

describe("Steam failures while receiving", () => {
    beforeEach(async () => {
        world = await LiveWorld.open();
    });

    afterEach(() => world.close());

    it("Should receive the item when the connection drops before Steam accepts", async () => {
        await buyNow(world, skinLot());
        world.steam.failures.failNext(ACCEPT, steamSocketClosed());
        sellerSends(world, skinLot());
        await world.pass(SECOND);
        world.steam.dropConnectionOf(OUR_STEAM_ID, steamNoConnection());
        await world.pass(HOUR);

        await expectReceivedOnce();
    });

    it("Should not accept twice when the connection drops after Steam accepted", async () => {
        await buyNow(world, skinLot());
        world.steam.failures.loseReplyOf(ACCEPT, steamNoConnection());
        sellerSends(world, skinLot());
        await world.pass(HOUR);

        await expectReceivedOnce();
        expect(accepts()).toBe(1);
    });

    it("Should settle a lost accept while a second purchase from the same seller is open", async () => {
        await buyNow(world, caseLot(), secondCase());
        world.steam.failures.loseReplyOf(ACCEPT, steamNoConnection());
        sellerSends(world, caseLot(), { gives: [steamItem(caseLot(), SWAPPED)] });
        world.market.purchases.sellerSends(secondCase().depositId);
        await world.pass(5 * MINUTE);
        sellerOffers(world, secondCase());
        await world.pass(HOUR);

        expect(ourItems(world)).toHaveLength(2);
        expect(world.market.purchases.receipts).toHaveLength(2);
        expect(world.market.purchases.disputes).toEqual([]);
    });

    it("Should tell the marketplace once when the reply to received is lost", async () => {
        await buyNow(world, skinLot());
        world.market.failures.loseReplyOf(/received$/, replyLost());
        sellerSends(world, skinLot());
        await world.pass(HOUR);

        await expectReceivedOnce();
    });

    it.failing("Should tell the marketplace later when received fails", async () => {
        await buyNow(world, skinLot());
        world.market.failures.failNext(/received$/, serverError());
        sellerSends(world, skinLot());
        await world.pass(HOUR);

        await expectReceivedOnce();
    });

    it("Should receive the item after Steam limits the requests for a few minutes", async () => {
        await buyNow(world, skinLot());
        world.steam.failures.failFor(5 * MINUTE, ANY_STEP, steamRateLimited());
        sellerSends(world, skinLot());
        await world.pass(HOUR);

        await expectReceivedOnce();
    });

    it("Should still receive the item when Steam limits us until ten minutes before the deadline", async () => {
        await buyNow(world, skinLot());
        sellerSends(world, skinLot());
        world.steam.failures.failFor(20 * MINUTE, ANY_STEP, steamRateLimited());
        await world.pass(HOUR);

        await expectReceivedOnce();
    });

    it("Should alert, and not dispute an offer it could not see, when Steam limits us past the deadline", async () => {
        await buyNow(world, skinLot());
        world.steam.failures.failFor(HOUR, ANY_STEP, steamRateLimited());
        sellerSends(world, skinLot());
        await world.pass(HOUR);

        expect(world.market.purchases.disputes).toEqual([]);
        expect(world.events(DELIVERY_LOG_EVENTS.DEADLINE_PASSED)).toHaveLength(1);
    });

    it("Should try again after the game's item server was down", async () => {
        await buyNow(world, skinLot());
        world.steam.failures.failNext(ACCEPT, steamItemServerDown());
        sellerSends(world, skinLot());
        await world.pass(HOUR);

        await expectReceivedOnce();
    });

    it("Should stop accepting and raise an alert when the account has a trade ban", async () => {
        await buyNow(world, skinLot());
        world.steam.failures.failFor(DAY, ACCEPT, steamTradeBan());
        sellerSends(world, skinLot());
        await world.pass(10 * MINUTE);

        expect(accepts()).toBe(1);
        expect(world.alerts()).toHaveLength(1);
    });

    it("Should not dispute the seller nor alert again when a trade ban lasts past the deadline", async () => {
        await buyNow(world, skinLot());
        world.steam.failures.failFor(DAY, ACCEPT, steamTradeBan());
        sellerSends(world, skinLot());
        await world.pass(HOUR);

        expect(world.market.purchases.disputes).toEqual([]);
        expect(world.alerts()).toEqual([
            expect.objectContaining({
                level: "error",
                event: DELIVERY_LOG_EVENTS.TRADE_BANNED,
                fields: expect.objectContaining({
                    accountId: world.account.id,
                    tradeId: world.market.purchases.idOf(LOT_ID),
                    itemName: skinLot().marketName,
                    sellerSteamId: skinLot().sellerSteamId,
                }),
            }),
        ]);
    });

    it("Should dispute neither of two identical copies when a trade ban stops both", async () => {
        await buyNow(world, caseLot(), secondCase());
        world.steam.failures.failFor(DAY, ACCEPT, steamTradeBan());
        sellerSends(world, caseLot());
        sellerSends(world, secondCase(), { gives: [steamItem(caseLot(), SWAPPED)] });
        await world.pass(HOUR);

        expect(world.market.purchases.disputes).toEqual([]);
        expect(world.events(DELIVERY_LOG_EVENTS.TRADE_BANNED)).toHaveLength(2);
    });

    it.each([
        { refusal: "the seller cannot trade", error: steamTargetCannotTrade },
        { refusal: "our device is new", error: steamNewDevice },
        { refusal: "a text only sounds like a trade ban", error: () => new Error(STEAM_TEXTS.tradeBan) },
    ])("Should try again, with no trade ban alert, when $refusal", async ({ error }) => {
        await buyNow(world, skinLot());
        world.steam.failures.failNext(ACCEPT, error());
        sellerSends(world, skinLot());
        await world.pass(HOUR);

        await expectReceivedOnce();
        expect(world.alerts()).toEqual([]);
    });

    it("Should receive an offer that arrives after a restart and mark it once", async () => {
        await buyNow(world, skinLot());
        await world.restart(MINUTE);
        sellerSends(world, skinLot());
        await world.pass(2 * MINUTE);
        await world.restart(MINUTE);
        world.market.purchases.repeatEndings(world.account);
        await world.pass(10 * MINUTE);

        await expectReceivedOnce();
        expect(accepts()).toBe(1);
    });

    it("Should receive an offer that arrived while the bot was off", async () => {
        await buyNow(world, skinLot());
        const back = world.restart(5 * MINUTE);
        sellerSends(world, skinLot());
        await back;
        await world.pass(2 * MINUTE);

        await expectReceivedOnce();
    });
});
