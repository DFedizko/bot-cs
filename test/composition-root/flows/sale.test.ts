import { TRADE_RECORD_LOG_EVENTS } from "@/contexts/trade-records/application/trade-record.log-events";
import type { CsgEvent } from "@/contexts/trading/shared/external/csgoempire/market/csg-socket.fake";
import type { DepositTradeStatusUpdate } from "@/contexts/trading/deposit/infrastructure/ws/csgoempire/deposit-trade-status";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import { BUYER_STEAM_ID } from "@/contexts/delivery/domain/__builders__/sale.builder";
import { DAY, HOUR, LiveWorld, MINUTE, OUR_STEAM_ID, SECOND } from "./__builders__/live-world.builder";
import {
    AUCTION_PRICE,
    buyerAccepts,
    LISTING_PRICE,
    listItem,
    offeredAssets,
    ownItem,
    SALE_TIME,
    saleRecord,
    sellItem,
    SOLD_ASSET,
} from "./__builders__/selling.builder";

const SENDING = 3;
const SENT = 5;
const ONE_RIGHT_OFFER = [{ to: BUYER_STEAM_ID, gives: [SOLD_ASSET], asks: [] }];

const isSentStatus = ({ payload }: CsgEvent): boolean =>
    (payload as DepositTradeStatusUpdate[])[0]?.data?.status === SENT;

let world: LiveWorld;

describe("Sale", () => {
    beforeEach(async () => {
        world = await LiveWorld.open();
        ownItem(world);
    });

    afterEach(() => world.close());

    it("Should deliver the item once and get the coins after the trade protection", async () => {
        const id = await sellItem(world);
        await world.pass(SALE_TIME);
        expect(offeredAssets(world)).toEqual(ONE_RIGHT_OFFER);
        expect(world.market.deposits.markedAsSent).toEqual([id]);

        buyerAccepts(world, id);
        await world.pass(MINUTE);
        expect((await saleRecord(world, id))?.status).toBe(TradeRecordStatus.REVERSIBLE);
        await world.pass(7 * DAY + HOUR, 10 * MINUTE);

        expect(await saleRecord(world, id)).toMatchObject({
            status: TradeRecordStatus.CREDITED,
            creditedCents: LISTING_PRICE,
        });
        expect(world.steam.itemsOf(OUR_STEAM_ID)).toEqual([]);
        expect(await world.coins()).toEqual({ total: 10_000 + LISTING_PRICE, reserved: 0 });
    });

    it("Should log once which deposit the transaction of a sale followed live belongs to", async () => {
        const id = await sellItem(world);
        await world.pass(SALE_TIME);
        buyerAccepts(world, id);
        await world.pass(7 * DAY + HOUR, 10 * MINUTE);

        const read = world.events(TRADE_RECORD_LOG_EVENTS.INVOICE_READ);
        expect(read.map(({ fields }) => fields.depositId)).toEqual([id]);
    });

    it("Should deliver to the highest bidder when the auction ends", async () => {
        const id = await listItem(world, AUCTION_PRICE);
        world.market.deposits.buyerBids(id, world.buyer, AUCTION_PRICE + 10);
        await world.pass(3 * MINUTE + SALE_TIME);

        expect(offeredAssets(world)).toEqual(ONE_RIGHT_OFFER);
        expect(world.market.deposits.markedAsSent).toEqual([id]);
    });

    it("Should send one offer when the buyer's events arrive twice and in the opposite order", async () => {
        const id = await listItem(world);
        world.account.socket.holdEvents();
        world.market.deposits.buyerBuys(id, world.buyer);
        await world.pass(10 * SECOND);
        world.account.socket.releaseEvents((held) => [...held, ...held].toReversed());
        await world.pass(SALE_TIME);

        expect(offeredAssets(world)).toEqual(ONE_RIGHT_OFFER);
        expect(world.market.deposits.markedAsSent).toEqual([id]);
    });

    it("Should send one offer when every later event arrives twice, in the opposite order, after the end", async () => {
        const id = await sellItem(world);
        await world.pass(5 * SECOND);
        const [sending] = world.market.deposits.activeOf(world.account);
        world.account.socket.holdEvents();
        await world.pass(MINUTE);
        buyerAccepts(world, id);
        const asked = { event: "trade_status", payload: [{ type: "deposit", data: { ...sending, status: SENDING } }] };
        world.account.socket.releaseEvents((held) => [asked, ...held, ...held].toReversed());
        await world.pass(SALE_TIME);

        expect(offeredAssets(world)).toEqual(ONE_RIGHT_OFFER);
        expect(world.market.deposits.markedAsSent).toEqual([id]);
        expect((await saleRecord(world, id))?.status).toBe(TradeRecordStatus.REVERSIBLE);
    });

    it("Should finish the sale when every event after the listing is lost", async () => {
        const id = await listItem(world);
        world.account.socket.disconnect();
        world.market.deposits.buyerBuys(id, world.buyer);
        await world.pass(SALE_TIME);

        expect(offeredAssets(world)).toEqual(ONE_RIGHT_OFFER);
        expect(world.market.deposits.markedAsSent).toEqual([id]);
    });

    it("Should finish the sale when only the sent status is lost", async () => {
        const id = await sellItem(world);
        await world.pass(30 * SECOND);
        world.account.socket.holdEvents();
        await world.pass(MINUTE);
        world.account.socket.releaseEvents((held) => held.filter((event) => !isSentStatus(event)));
        buyerAccepts(world, id);
        await world.pass(SALE_TIME);

        expect(offeredAssets(world)).toEqual(ONE_RIGHT_OFFER);
        expect((await saleRecord(world, id))?.status).toBe(TradeRecordStatus.REVERSIBLE);
    });
});
