import { SetCostCommand } from "@/contexts/trade-records/application/set-cost/set-cost.command";
import { TRADE_RECORD_LOG_EVENTS } from "@/contexts/trade-records/application/trade-record.log-events";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import {
    TRADE_RECORD_EVENTS_DAO,
    TRADE_RECORDS_PROJECTION_DAO,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import {
    rateLimited,
    serverError,
} from "@/contexts/trading/shared/external/csgoempire/market/__mocks__/csg-failures.mock";
import { DAY, HOUR, LiveWorld, MINUTE, SECOND } from "./__builders__/live-world.builder";
import { LOT_PRICE } from "./__builders__/lots.builder";
import {
    buyerAccepts,
    LISTING_PRICE,
    listItem,
    openOffers,
    ownItem,
    SALE_TIME,
    sellItem,
} from "./__builders__/selling.builder";

const COST = 1_500;
const SOON = 3 * MINUTE;
const STARTUP_READS = 30 * SECOND;
const LAST_RETRY = 18 * MINUTE;
const NEXT_RUN = 12 * MINUTE;
const ACTIVE_TRADES = /^GET \/trading\/user\/trades$/;
const SALE_LOOKUP = /^GET \/trading\/user\/trade\/\d+\/deposit$/;
const NO_SALE = { saleCents: null, soldAt: null, creditedCents: null, profitCents: null };
const SALE_STEPS = [
    "trade_record.opened",
    "trade_record.listed",
    "trade_record.sold",
    "trade_record.delivered",
    "trade_record.reversal_window_started",
].toSorted();

let world: LiveWorld;

const rows = () => world.bot.get(TRADE_RECORDS_PROJECTION_DAO).readAll();
const steps = async () =>
    (await world.bot.get(TRADE_RECORD_EVENTS_DAO).readAll()).map(({ eventType }) => eventType).toSorted();
const reconnect = async (): Promise<void> => {
    world.account.socket.connect();
    await world.pass(SOON);
};
const setCost = async (): Promise<void> => {
    const [{ tradeRecordId }] = await rows();
    await world.dispatch(new SetCostCommand({ tradeRecordId, purchaseCents: COST }));
};
const passUntilDeadline = async (): Promise<void> => {
    const { deadline } = world.market.deposits.salesOf(world.account)[0];
    await world.pass(deadline - 2 * MINUTE - Date.now(), MINUTE);
};

describe("Messages of a sale the bot missed", () => {
    beforeEach(async () => {
        world = await LiveWorld.open();
        ownItem(world);
    });

    afterEach(() => world.close());

    it("Should record the listing, the sale and the acceptance soon after the connection comes back", async () => {
        world.account.socket.disconnect();
        const id = await sellItem(world);
        await world.pass(SALE_TIME);
        buyerAccepts(world, id);
        await reconnect();

        expect(await rows()).toMatchObject([{ status: TradeRecordStatus.REVERSIBLE, depositId: id }]);
    });

    it.each([
        { when: "it was off", quietFor: 2 * MINUTE, offlineFor: MINUTE, comeBack: () => world.restart() },
        { when: "the connection was lost at startup", quietFor: 0, offlineFor: MINUTE, comeBack: reconnect },
        { when: "the connection was lost a moment", quietFor: SOON, offlineFor: 20 * SECOND, comeBack: reconnect },
        { when: "the connection was lost for minutes", quietFor: SOON, offlineFor: 2 * MINUTE, comeBack: reconnect },
        { when: "the connection was lost for longer", quietFor: SOON, offlineFor: 9 * MINUTE, comeBack: reconnect },
    ])("Should record a sale as it was, without an alert, when $when", async ({ quietFor, offlineFor, comeBack }) => {
        await world.pass(quietFor);
        world.account.socket.disconnect();
        await sellItem(world);
        await world.pass(offlineFor);
        await comeBack();
        await world.pass(LAST_RETRY, MINUTE);

        expect(await rows()).toMatchObject([{ status: TradeRecordStatus.SOLD, saleReferenceCents: LOT_PRICE }]);
        expect(world.alerts()).toEqual([]);
    });

    it("Should show the right profit when the credit comes after the repair", async () => {
        world.account.socket.disconnect();
        const id = await sellItem(world);
        await world.pass(SALE_TIME);
        await reconnect();
        await setCost();
        buyerAccepts(world, id);
        await world.pass(7 * DAY + HOUR, 10 * MINUTE);

        expect(await rows()).toMatchObject([
            {
                status: TradeRecordStatus.CREDITED,
                creditedCents: LISTING_PRICE,
                profitCents: LISTING_PRICE - COST,
            },
        ]);
    });

    it("Should record each step once when the live messages come after the repair", async () => {
        world.account.socket.holdEvents();
        const id = await sellItem(world);
        await world.pass(SALE_TIME);
        buyerAccepts(world, id);
        await world.pass(NEXT_RUN);
        expect(await steps()).toEqual(SALE_STEPS);

        world.account.socket.releaseEvents();
        await world.pass(NEXT_RUN);

        expect(await steps()).toEqual(SALE_STEPS);
    });

    it("Should add nothing to a sale it heard in full", async () => {
        const id = await sellItem(world);
        await world.pass(NEXT_RUN);
        buyerAccepts(world, id);
        await world.pass(HOUR);

        expect(await steps()).toEqual(SALE_STEPS);
        expect(world.alerts()).toEqual([]);
    });

    it.each([
        { what: "the active trades meet a 429", call: ACTIVE_TRADES, error: rateLimited },
        { what: "the active trades meet a server error", call: ACTIVE_TRADES, error: serverError },
        { what: "the sale meets a server error", call: SALE_LOOKUP, error: serverError },
    ])("Should change nothing when $what, and repair it on the next run", async ({ call, error }) => {
        await world.pass(STARTUP_READS);
        const id = await listItem(world);
        const before = await rows();
        world.account.socket.disconnect();
        world.market.deposits.buyerCancels(id);
        world.market.failures.failFor(SOON, call, error());
        await reconnect();
        expect(await rows()).toEqual(before);
        expect(world.events(TRADE_RECORD_LOG_EVENTS.ACTIVE_TRADES_FAILED)).toHaveLength(1);

        await world.pass(NEXT_RUN);

        expect(await rows()).toMatchObject([{ ...NO_SALE, status: TradeRecordStatus.TRADABLE }]);
    });

    describe("When the buyer never accepts", () => {
        let id: number;

        beforeEach(async () => {
            world.account.socket.disconnect();
            id = await sellItem(world);
            await world.pass(SALE_TIME);
        });

        const expectNoSale = async (): Promise<void> => {
            expect(await rows()).toMatchObject([{ ...NO_SALE, status: TradeRecordStatus.TRADABLE }]);
            expect(openOffers(world)).toEqual([]);
        };

        it("Should show no sale and no profit, before and after support cancels", async () => {
            await reconnect();
            await setCost();
            world.account.socket.disconnect();
            await passUntilDeadline();
            await world.pass(2 * MINUTE);
            world.market.deposits.buyerMissesDeadline(id);
            await world.pass(NEXT_RUN);
            await expectNoSale();

            world.market.deposits.supportCancels(id);
            await world.pass(NEXT_RUN);

            await expectNoSale();
        });

        it("Should show no sale and no profit when it was off at the deadline", async () => {
            await passUntilDeadline();
            const back = world.restart(5 * MINUTE);
            await world.pass(3 * MINUTE);
            world.market.deposits.buyerMissesDeadline(id);
            await back;
            await world.pass(NEXT_RUN);
            await expectNoSale();

            world.market.deposits.supportCancels(id);
            await world.restart();
            await world.pass(NEXT_RUN);

            await expectNoSale();
        });
    });
});
