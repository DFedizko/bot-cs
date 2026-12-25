import { MARKET_NAME } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { LiveWorld, MINUTE, SECOND } from "./__builders__/live-world.builder";
import { LOT_ID, LOT_PRICE, skinLot } from "./__builders__/lots.builder";

let world: LiveWorld;

const bidOnLongAuction = async () => {
    await world.wants(MARKET_NAME, 1_200);
    world.market.auctions.list(skinLot({ endsAt: Date.now() + 10 * MINUTE }));
    await world.pass(SECOND);
};
const missRivalBid = async () => {
    world.account.socket.disconnect();
    world.market.auctions.rivalBids(LOT_ID);
    await world.pass(10 * SECOND);
    world.account.socket.connect();
    await world.pass(SECOND);
};

describe("Connection lost during an auction", () => {
    beforeEach(async () => {
        world = await LiveWorld.open();
    });

    afterEach(() => world.close());

    it("Should hear and answer new rival bids after it reconnects", async () => {
        await bidOnLongAuction();
        world.account.socket.disconnect();
        await world.pass(10 * SECOND);
        world.account.socket.connect();
        await world.pass(SECOND);
        world.market.auctions.rivalBids(LOT_ID);
        await world.pass(SECOND);

        expect(world.bidsOn(LOT_ID)).toEqual([LOT_PRICE, 1_020]);
    });

    it("Should answer a rival bid it missed when it next checks the account", async () => {
        await bidOnLongAuction();
        await missRivalBid();
        await world.pass(6 * MINUTE);

        expect(world.market.auctions.bidOf(LOT_ID)).toEqual({ cents: 1_020, bidderId: world.account.id });
    });

    it.failing("Should answer a rival bid it missed as soon as it reconnects", async () => {
        await bidOnLongAuction();
        await missRivalBid();

        expect(world.market.auctions.bidOf(LOT_ID)).toEqual({ cents: 1_020, bidderId: world.account.id });
    });
});
