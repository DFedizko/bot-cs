import { STEAM_OFFER_STATE } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import { DepositEnding } from "@/contexts/shared-kernel/events/deposit-ending";
import { DepositEndedEvent } from "@/contexts/shared-kernel/events/deposit-ended.event";
import { RecordDepositEndingCommand } from "@/contexts/trade-records/application/record-deposit-ending/record-deposit-ending.command";
import { SetCostCommand } from "@/contexts/trade-records/application/set-cost/set-cost.command";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import {
    TRADE_RECORD_FAILED_EVENTS_DAO,
    TRADE_RECORD_FAILURES,
    TRADE_RECORDS_PROJECTION_DAO,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { ActivityPage } from "./__builders__/activity-page.builder";
import { DAY, HOUR, LiveWorld, MINUTE, SECOND } from "./__builders__/live-world.builder";
import {
    LISTING_PRICE,
    listItem,
    openOffers,
    ownItem,
    SALE_TIME,
    sellItem,
    sentOffers,
} from "./__builders__/selling.builder";

const COST = 1_500;
const NEW_PRICE = LISTING_PRICE + 100;
const ATTEMPTS = 6;
const REFUSED = `A trade record can't go from "reversible" to "tradable"`;
const NO_SALE = { saleCents: null, saleReferenceCents: null, soldAt: null, reversalWindowEndsAt: null };

let world: LiveWorld;
let unaccepted: number;

const rows = () => world.bot.get(TRADE_RECORDS_PROJECTION_DAO).readAll();
const failedFacts = () => world.bot.get(TRADE_RECORD_FAILED_EVENTS_DAO).listUnresolved();
const missTheDeadline = async (): Promise<number> => {
    const id = await sellItem(world);
    await world.pass(SALE_TIME);
    const { deadline } = world.market.deposits.salesOf(world.account)[0];
    await world.pass(deadline - 2 * MINUTE - Date.now(), MINUTE);
    await world.pass(deadline - SECOND - Date.now());
    world.market.deposits.buyerMissesDeadline(id);
    await world.pass(MINUTE);
    return id;
};
const supportCancels = async (): Promise<void> => {
    world.market.deposits.supportCancels(unaccepted);
    await world.pass(MINUTE);
};
const cancelOfferByHand = async (): Promise<void> => {
    sentOffers(world).forEach((offer) => world.steam.settle(offer, STEAM_OFFER_STATE.CANCELED));
    await world.pass(DAY + HOUR, 10 * MINUTE);
};
const sellAgain = async (id: number): Promise<void> => {
    world.market.deposits.buyerBuys(id, world.buyer);
    await world.pass(SALE_TIME);
    openOffers(world).forEach((offer) => world.steam.accept(offer));
    world.market.deposits.buyerReceives(id);
    await world.pass(7 * DAY + HOUR, 10 * MINUTE);
};
const failTheCancellation = async (): Promise<void> => {
    world.account.socket.disconnect();
    world.market.deposits.supportCancels(unaccepted);
    const at = Date.now();
    const command = new RecordDepositEndingCommand({ depositId: unaccepted, ending: DepositEnding.CANCELLED, at });
    await world.bot.get(TRADE_RECORD_FAILURES).handOver({
        deferred: { eventName: DepositEndedEvent.EVENT_NAME, command },
        reason: REFUSED,
        attempts: ATTEMPTS,
        firstFailedAt: at,
        lastFailedAt: at,
    });
};

describe("Sale the buyer never accepts before its deadline", () => {
    beforeEach(async () => {
        world = await LiveWorld.open();
        ownItem(world);
        unaccepted = await missTheDeadline();
        const [{ tradeRecordId }] = await rows();
        await world.dispatch(new SetCostCommand({ tradeRecordId, purchaseCents: COST }));
    });

    afterEach(() => world.close());

    it("Should show no sale and no profit as soon as the bot cancels the offer", async () => {
        expect(openOffers(world)).toEqual([]);
        expect(await rows()).toMatchObject([{ ...NO_SALE, status: TradeRecordStatus.TRADABLE, profitCents: null }]);
        expect(await failedFacts()).toEqual([]);
    });

    it("Should show no sale and no profit once support cancels it", async () => {
        await supportCancels();

        expect(await rows()).toMatchObject([{ ...NO_SALE, status: TradeRecordStatus.TRADABLE, profitCents: null }]);
        expect(await failedFacts()).toEqual([]);
    });

    it("Should keep only the second sale's profit when the item is listed again and sold", async () => {
        await supportCancels();
        await cancelOfferByHand();
        const listed = await listItem(world, NEW_PRICE);
        await sellAgain(listed);

        expect(await rows()).toMatchObject([
            {
                status: TradeRecordStatus.CREDITED,
                depositId: listed,
                saleCents: NEW_PRICE,
                creditedCents: NEW_PRICE,
                profitCents: NEW_PRICE - COST,
            },
        ]);
        expect(await failedFacts()).toEqual([]);
        expect((await world.coins()).total).toBe(10_000 + NEW_PRICE);
    });

    describe("When the record already refused the cancellation", () => {
        beforeEach(async () => {
            await failTheCancellation();
            await world.restart();
        });

        it("Should be listed again, with nothing left of the old sale, by the new listing", async () => {
            const listed = await listItem(world, NEW_PRICE);

            expect(await rows()).toMatchObject([
                { ...NO_SALE, status: TradeRecordStatus.LISTED, depositId: listed, profitCents: null },
            ]);
            expect(await failedFacts()).toHaveLength(1);
        });

        it("Should show the new listing in progress and the old sale ended on the activity page", async () => {
            const listed = await listItem(world, NEW_PRICE);
            const page = await ActivityPage.open(world);

            expect(page.state.skins).toMatchObject([{ itemId: String(listed), step: "listed" }]);
            expect(page.state.finished).toMatchObject([{ itemId: String(unaccepted), result: "listing_cancelled" }]);
            page.close();
        });

        it.failing("Should be listed again at startup when the item was listed while the bot was off", async () => {
            world.account.socket.disconnect();
            const listed = await listItem(world, NEW_PRICE);
            await world.restart();
            await world.pass(MINUTE);

            expect(await rows()).toMatchObject([{ status: TradeRecordStatus.LISTED, depositId: listed }]);
        });
    });
});
