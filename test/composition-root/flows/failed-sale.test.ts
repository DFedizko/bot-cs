import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import { STEAM_OFFER_STATE } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import {
    steamNoConfirmation,
    steamRateLimited,
    steamSocketClosed,
    steamTradeBan,
} from "@/contexts/delivery/external/steam/network/__mocks__/steam-errors.mock";
import {
    rateLimited,
    replyLost,
    serverError,
} from "@/contexts/trading/shared/external/csgoempire/market/__mocks__/csg-failures.mock";
import { DAY, HOUR, LiveWorld, MINUTE, SECOND } from "./__builders__/live-world.builder";
import {
    buyerAccepts,
    listItem,
    openOffers,
    ownItem,
    SALE_TIME,
    saleRecord,
    sellItem,
    sentOffers,
} from "./__builders__/selling.builder";

const { ACTIVE, CANCELED } = STEAM_OFFER_STATE;
const TIMED_OUT = 9;
const SEND = /^send$/;
const CONFIRM = /^confirm$/;
const MARK_SENT = /\/sent$/;

let world: LiveWorld;

const expectOneSale = (id: number) => {
    expect(sentOffers(world).map(({ state }) => state)).toEqual([ACTIVE]);
    expect(world.market.deposits.markedAsSent).toEqual([id]);
};
const sends = () => world.steam.calls.filter((step) => step === "send").length;

describe("Sale that goes wrong", () => {
    beforeEach(async () => {
        world = await LiveWorld.open();
        ownItem(world);
    });

    afterEach(() => world.close());

    it("Should not send twice when it restarts before the offer is marked as sent", async () => {
        world.market.failures.failFor(MINUTE, MARK_SENT, serverError());
        const id = await sellItem(world);
        await world.pass(10 * SECOND);
        expect(openOffers(world)).toHaveLength(1);

        await world.restart(MINUTE);
        await world.pass(SALE_TIME);

        expectOneSale(id);
    });

    it("Should cancel the offer when the buyer never accepts it before the deadline", async () => {
        const id = await sellItem(world);
        await world.pass(12 * HOUR + 10 * MINUTE, 10 * SECOND);

        expect(world.market.deposits.salesOf(world.account)[0].status).toBe(TIMED_OUT);
        expect(sentOffers(world).map(({ state }) => state)).toEqual([CANCELED]);
        expect((await saleRecord(world, id))?.status).toBe(TradeRecordStatus.TRADABLE);
    });

    it("Should cancel the offer when the buyer cancels the purchase", async () => {
        const id = await sellItem(world);
        await world.pass(SALE_TIME);
        world.market.deposits.buyerCancels(id);
        await world.pass(SALE_TIME);

        expect(sentOffers(world).map(({ state }) => state)).toEqual([CANCELED]);
        expect((await saleRecord(world, id))?.status).toBe(TradeRecordStatus.TRADABLE);
    });

    it("Should alert and record a sale that is reversed after the buyer got the item", async () => {
        const id = await sellItem(world);
        await world.pass(SALE_TIME);
        buyerAccepts(world, id);
        await world.pass(DAY, HOUR);
        const alerts = world.alerts().length;
        world.market.deposits.reverse(id);
        await world.pass(MINUTE);

        expect(world.alerts().length).toBeGreaterThan(alerts);
        expect((await saleRecord(world, id))?.status).toBe(TradeRecordStatus.REVERSED);
    });

    it("Should send the item after Steam limits us for a few minutes", async () => {
        world.steam.failures.failFor(5 * MINUTE, SEND, steamRateLimited());
        const id = await sellItem(world);
        await world.pass(20 * MINUTE);

        expectOneSale(id);
    });

    it("Should confirm the same offer later when the confirmation is not there yet", async () => {
        world.steam.failures.failNext(CONFIRM, steamNoConfirmation("6900000001"));
        const id = await sellItem(world);
        await world.pass(20 * MINUTE);

        expectOneSale(id);
    });

    it("Should find an offer whose reply was lost and not send another one", async () => {
        world.steam.failures.loseReplyOf(SEND, steamSocketClosed());
        const id = await sellItem(world);
        await world.pass(20 * MINUTE);

        expectOneSale(id);
    });

    it("Should alert when Steam refuses the buyer for a trade ban", async () => {
        world.steam.failures.failFor(HOUR, SEND, steamTradeBan());
        await sellItem(world);
        await world.pass(SALE_TIME);

        expect(world.alerts().length).toBeGreaterThan(0);
    });

    it.failing("Should stop sending once Steam says the buyer has a trade ban", async () => {
        world.steam.failures.failFor(HOUR, SEND, steamTradeBan());
        await sellItem(world);
        await world.pass(HOUR);

        expect(sends()).toBe(1);
    });

    it("Should finish the sale when the reply to marking it as sent is lost", async () => {
        world.market.failures.loseReplyOf(MARK_SENT, replyLost());
        const id = await sellItem(world);
        await world.pass(20 * MINUTE);
        buyerAccepts(world, id);
        await world.pass(MINUTE);

        expect(sentOffers(world)).toHaveLength(1);
        expect((await saleRecord(world, id))?.status).toBe(TradeRecordStatus.REVERSIBLE);
    });

    it.failing("Should mark as sent only once when the reply is lost", async () => {
        world.market.failures.loseReplyOf(MARK_SENT, replyLost());
        const id = await sellItem(world);
        await world.pass(20 * MINUTE);

        expect(world.market.deposits.markedAsSent).toEqual([id]);
    });

    it("Should not list an item twice when the reply to the deposit is lost", async () => {
        world.market.failures.loseReplyOf(/POST \/trading\/deposit$/, replyLost());
        await listItem(world).catch(() => {});
        await world.pass(20 * MINUTE);

        expect(world.market.deposits.salesOf(world.account)).toHaveLength(1);
    });

    it("Should finish the sale after the marketplace limits the reconciler", async () => {
        world.account.socket.disconnect();
        const id = await sellItem(world);
        world.market.failures.failFor(3 * MINUTE, /user\/trades$/, rateLimited());
        await world.pass(20 * MINUTE);

        expectOneSale(id);
    });
});
