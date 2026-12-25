import { AUCTION_PARTICIPATION_REPO } from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { MARKET_NAME } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { LiveWorld, MINUTE, SECOND } from "./__builders__/live-world.builder";
import { LOT_ID, LOT_PRICE, skinLot } from "./__builders__/lots.builder";

const BID_CALL = /\/bid$/;
const SLOW_REPLY_MS = 2_400;
const RIVAL_BID = 1_010;

let world: LiveWorld;

const startAuction = async (maxCents: number) => {
    await world.wants(MARKET_NAME, maxCents);
    world.market.auctions.list(skinLot());
    await world.pass(SECOND);
};
const rivalBids = async (cents?: number) => {
    world.market.auctions.rivalBids(LOT_ID, cents);
    await world.pass(SECOND);
};

const refuseFirstBidLate = async () => {
    await world.wants(MARKET_NAME, 1_200);
    world.http.delayReplyOf(BID_CALL, SLOW_REPLY_MS);
    world.market.auctions.list(skinLot());
    world.account.socket.holdEvents();
    world.market.auctions.rivalBids(LOT_ID, RIVAL_BID);
    await world.pass(SECOND);
    world.account.socket.releaseEvents();
    await world.pass(5 * SECOND);
};

describe("Bidding war", () => {
    beforeEach(async () => {
        world = await LiveWorld.open();
    });

    afterEach(() => world.close());

    it("Should answer each rival bid until the max price and never above it", async () => {
        await startAuction(1_045);

        await rivalBids();
        await rivalBids();
        await rivalBids();

        expect(world.bidsOn(LOT_ID)).toEqual([1_000, 1_020, 1_040]);
        expect((await world.coins()).reserved).toBe(0);
    });

    it("Should bid the price a refusal asks for when a rival's event has not arrived", async () => {
        await world.wants(MARKET_NAME, 1_200);
        world.market.auctions.list(skinLot());
        world.account.socket.holdEvents();
        world.market.auctions.rivalBids(LOT_ID, RIVAL_BID);
        await world.pass(SECOND);

        expect(world.bidsOn(LOT_ID)).toEqual([LOT_PRICE, 1_020]);
        expect(await world.coins()).toEqual({ total: 10_000, reserved: 1_020 });
    });

    it("Should give up and free the coins when a refusal asks for more than the max price", async () => {
        await world.wants(MARKET_NAME, 1_015);
        world.market.auctions.list(skinLot());
        world.account.socket.holdEvents();
        world.market.auctions.rivalBids(LOT_ID, RIVAL_BID);
        await world.pass(SECOND);

        expect(world.bidsOn(LOT_ID)).toEqual([LOT_PRICE]);
        expect((await world.coins()).reserved).toBe(0);
    });

    it("Should answer a rival whose bid arrives before the reply to our first one", async () => {
        await world.wants(MARKET_NAME, 1_200);
        world.http.delayReplyOf(BID_CALL, SLOW_REPLY_MS);
        world.market.auctions.list(skinLot());
        await world.pass(SECOND);
        await rivalBids();
        await world.pass(5 * SECOND);

        expect(world.market.auctions.bidOf(LOT_ID)).toEqual({ cents: 1_020, bidderId: world.account.id });
        expect((await world.coins()).reserved).toBe(1_020);
    });

    it("Should leave, and stay out, when the rival who came before our first reply goes above the max", async () => {
        await world.wants(MARKET_NAME, 1_200);
        world.http.delayReplyOf(BID_CALL, SLOW_REPLY_MS);
        world.market.auctions.list(skinLot());
        await world.pass(SECOND);
        await rivalBids(1_195);
        await world.pass(5 * SECOND);
        await rivalBids();

        expect(world.bidsOn(LOT_ID)).toEqual([LOT_PRICE]);
        expect(world.events("auction.left")).toHaveLength(1);
        expect(await world.bot.get(AUCTION_PARTICIPATION_REPO).findAll()).toEqual([]);
        expect((await world.coins()).reserved).toBe(0);
    });

    it("Should keep one bid when the refusal of our first one arrives after we answered the rival", async () => {
        await refuseFirstBidLate();

        expect(world.bidsOn(LOT_ID)).toEqual([LOT_PRICE, 1_020]);
        expect(await world.coins()).toEqual({ total: 10_000, reserved: 1_020 });
    });

    it("Should still answer rivals after a restart when only the answer to a rival was accepted", async () => {
        await refuseFirstBidLate();
        await world.restart();
        await rivalBids();

        expect(world.market.auctions.bidOf(LOT_ID)).toEqual({ cents: 1_040, bidderId: world.account.id });
    });

    it("Should free the coins when a rival wins before the reply to our first bid", async () => {
        await world.wants(MARKET_NAME, 1_005);
        world.http.delayReplyOf(BID_CALL, 10 * SECOND);
        world.market.auctions.list(skinLot({ endsAt: Date.now() + 3 * SECOND }));
        await world.pass(SECOND);
        await rivalBids();
        await world.pass(MINUTE);

        expect(world.bidsOn(LOT_ID)).toEqual([LOT_PRICE]);
        expect(await world.coins()).toEqual({ total: 10_000, reserved: 0 });
    });

    it("Should answer a rival whose bid arrives before the reply to our counter-bid", async () => {
        await startAuction(1_200);
        world.http.delayReplyOf(BID_CALL, SLOW_REPLY_MS);
        await rivalBids();
        await rivalBids();
        await world.pass(5 * SECOND);

        expect(world.market.auctions.bidOf(LOT_ID)).toEqual({ cents: 1_040, bidderId: world.account.id });
        expect((await world.coins()).reserved).toBe(1_040);
    });

    it("Should keep the coins of a win whose bid was answered after the auction ended", async () => {
        const endsAt = Date.now() + 2 * SECOND;
        await world.wants(MARKET_NAME, 1_200);
        world.http.delayReplyOf(BID_CALL, 10 * SECOND);
        world.market.auctions.list(skinLot({ endsAt }));

        await world.pass(MINUTE);

        expect(await world.coins()).toEqual({ total: 10_000, reserved: LOT_PRICE });
    });
});
