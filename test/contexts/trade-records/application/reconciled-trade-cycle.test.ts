import { logged } from "@/__builders__/logged.builder";
import type { Container } from "inversify";
import { ASYNC_EVENT_BUS, ASYNC_EVENT_LISTENER, QUERY_BUS } from "@/packages/external/di/packages.identifiers";
import {
    CSG_TRADE_HISTORY_HTTP,
    TRADE_RECORD_COMMAND_QUEUE,
    TRADE_RECORD_REPOSITORY,
    TRADE_RECORD_SYNC_CURSORS_DAO,
    TRADES_RECONCILER,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import {
    CSG_DEPOSIT_WS_CLIENT,
    DEPOSITS_WS_CONTROLLER,
} from "@/contexts/trading/deposit/external/di/deposit.identifiers";
import { TradeRecordOrigin } from "@/contexts/trade-records/domain/trade-record/trade-record-origin";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import { TradeMetrics } from "@/contexts/trade-records/domain/trade-metrics/trade-metrics";
import { GetTradeRecordQuery } from "@/contexts/trade-records/application/get-trade-record/get-trade-record.query";
import { depositTestContainer } from "../../trading/deposit/__builders__/deposit-test-container.builder";
import {
    type CsgDepositWsClientFakeAdapter,
    DEPOSITOR_ACCOUNT_ID,
} from "../../trading/deposit/external/ws/csgoempire/csg-deposit.ws-client.fake-adapter";
import { projectionOf } from "./__builders__/saved-trade-record.builder";
import { withHistory } from "./reconcile-trades/__builders__/reconciled-records.builder";
import type { CsgTradeHistoryHttpFakeAdapter } from "../external/http/csgoempire/csg-trade-history.http.fake-adapter";
import {
    MP7_SENDING_AT,
    mp7ActiveDeposit,
    mp7CapturedTradeStatuses,
} from "./__mocks__/mp7-captured-trade-statuses.mock";
import {
    MP7_DEPOSIT_ID,
    MP7_LISTED_AT,
    MP7_REVERSIBLE_AT,
    MP7_SELLER_CLICKED_SEND_AT,
    mp7Deposit,
    mp7Withdrawal,
} from "../external/http/csgoempire/__mocks__/trades.mock";
import {
    creditTransaction,
    MP7_BOUGHT_AT,
    MP7_CREDITED_AT,
    MP7_EXPECTED_PRICE,
    MP7_PURCHASE_CENTS,
    partialCreditTransaction,
    purchaseTransaction,
} from "../external/http/csgoempire/__mocks__/transactions.mock";

const TRADE_STATUS = "trade_status";
const LONG_AGO = 0;
const DAY_MS = 86_400_000;
const BASIS_POINTS = 10_000;
const PARTS_PER_MILLION = 1_000_000;
const PROFIT_CENTS = MP7_EXPECTED_PRICE - MP7_PURCHASE_CENTS;
const CYCLE_MS = MP7_CREDITED_AT - MP7_BOUGHT_AT;
const RETURN = PROFIT_CENTS / MP7_PURCHASE_CENTS;
const CYCLE_STEPS = [
    "trade_record.opened",
    "trade_record.receiving_started",
    "trade_record.above_recommended_reported",
    "trade_record.received",
    "trade_record.unlocked",
    "trade_record.listed",
    "trade_record.sold",
    "trade_record.reversal_window_started",
    "trade_record.credited",
];

const recordedState = async () =>
    (await container.get(TRADE_RECORD_REPOSITORY).getByDepositId(MP7_DEPOSIT_ID)).toPrimitives();

const timelineOf = async (tradeRecordId: string) =>
    (await container.get(QUERY_BUS).ask(new GetTradeRecordQuery({ tradeRecordId }))).timeline;

const isChronological = (moments: number[]) =>
    moments.every((moment, index) => index === 0 || moment >= (moments[index - 1] ?? moment));

const replayCaptures = async (captures: unknown[]) => {
    container.get(DEPOSITS_WS_CONTROLLER);
    const wsClient = container.get(CSG_DEPOSIT_WS_CLIENT) as CsgDepositWsClientFakeAdapter;
    await captures.reduce<Promise<void>>(
        (previous, payload) => previous.then(() => wsClient.receive(TRADE_STATUS, payload)),
        Promise.resolve(),
    );
    await container.get(TRADE_RECORD_COMMAND_QUEUE).whenIdle();
};

const recordWholeCycle = async (captures = mp7CapturedTradeStatuses()) => {
    const history = container.get(CSG_TRADE_HISTORY_HTTP) as CsgTradeHistoryHttpFakeAdapter;
    const reconciler = container.get(TRADES_RECONCILER);
    await reconciler.reconcile(DEPOSITOR_ACCOUNT_ID);
    await replayCaptures(captures);
    history.append(partialCreditTransaction(), creditTransaction());
    await reconciler.reconcile(DEPOSITOR_ACCOUNT_ID);
};

const cycleContainer = async (deposits: ReturnType<typeof mp7ActiveDeposit>[]) => {
    const cycle = depositTestContainer({ deposits });
    withHistory(cycle, {
        transactions: [purchaseTransaction()],
        withdrawals: [mp7Withdrawal()],
        deposits: [mp7Deposit()],
    });
    cycle.get(ASYNC_EVENT_BUS).addSubscribers(cycle.getAll(ASYNC_EVENT_LISTENER));
    await cycle
        .get(TRADE_RECORD_SYNC_CURSORS_DAO)
        .save({ accountId: DEPOSITOR_ACCOUNT_ID, lastSyncedAt: LONG_AGO, readAt: LONG_AGO });
    return cycle;
};

const recordCycleMissingTheSale = async () => {
    container = await cycleContainer([]);
    const [listing] = mp7CapturedTradeStatuses();
    await recordWholeCycle([listing]);
};

let container: Container;

describe("Recording a real trade cycle through the reconciler and the captured deposit updates", () => {
    beforeEach(async () => {
        container = await cycleContainer([mp7ActiveDeposit()]);
    });

    it("Should credit the manual trade with its profit, return and cycle time", async () => {
        await recordWholeCycle();

        const [row] = await projectionOf(container);
        expect(row).toMatchObject({
            origin: TradeRecordOrigin.MANUAL,
            status: TradeRecordStatus.CREDITED,
            purchaseCents: MP7_PURCHASE_CENTS,
            creditedCents: MP7_EXPECTED_PRICE,
            profitCents: PROFIT_CENTS,
            returnBps: Math.round(RETURN * BASIS_POINTS),
            cycleTimeMs: CYCLE_MS,
            dailyReturnPpm: Math.round(((1 + RETURN) ** (DAY_MS / CYCLE_MS) - 1) * PARTS_PER_MILLION),
        });
    });

    it("Should record every captured deposit step live, without a failed fact", async () => {
        await recordWholeCycle();

        expect(logged(container).entries.filter(({ level }) => level === "error")).toEqual([]);
    });

    it("Should date the sale when CSGOEmpire reported it, between the listing and the reversal window", async () => {
        await recordWholeCycle();

        expect(await recordedState()).toMatchObject({
            listedAt: MP7_LISTED_AT,
            soldAt: MP7_SENDING_AT,
            reversibleAt: MP7_REVERSIBLE_AT,
            creditedAt: MP7_CREDITED_AT,
        });
    });

    it("Should time the listing to the sale from CSGOEmpire's own times", async () => {
        await recordWholeCycle();

        expect(TradeMetrics.of(await recordedState()).listedToSoldMs).toBe(MP7_SENDING_AT - MP7_LISTED_AT);
    });

    it("Should keep every step of the cycle in order, each dated after the one before", async () => {
        await recordWholeCycle();

        const timeline = await timelineOf((await recordedState()).id);
        expect({
            steps: timeline.map((step) => step.event),
            chronological: isChronological(timeline.map((step) => Date.parse(step.at))),
        }).toEqual({ steps: CYCLE_STEPS, chronological: true });
    });

    describe("When the bot missed the sale and the reconciler records it", () => {
        it("Should date the sale when the seller clicked send, the only sale time CSGOEmpire's history keeps", async () => {
            await recordCycleMissingTheSale();

            expect(await recordedState()).toMatchObject({
                listedAt: MP7_LISTED_AT,
                soldAt: MP7_SELLER_CLICKED_SEND_AT,
                reversibleAt: MP7_REVERSIBLE_AT,
            });
        });

        it("Should still keep every step of the cycle in order", async () => {
            await recordCycleMissingTheSale();

            const timeline = await timelineOf((await recordedState()).id);
            expect(isChronological(timeline.map((step) => Date.parse(step.at)))).toBe(true);
        });
    });
});
