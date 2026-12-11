import type { Container } from "inversify";
import { ASYNC_EVENT_BUS, ASYNC_EVENT_LISTENER, LOGGER } from "@/packages/external/di/packages.identifiers";
import {
    TRADE_RECORD_COMMAND_QUEUE,
    TRADE_RECORD_SYNC_CURSORS_DAO,
    TRADES_RECONCILER,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import {
    CSG_DEPOSIT_WS_CLIENT,
    DEPOSITS_WS_CONTROLLER,
} from "@/contexts/trading/deposit/external/di/deposit.identifiers";
import { TradeRecordOrigin } from "@/contexts/trade-records/domain/trade-record/trade-record-origin";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import { depositTestContainer } from "../../trading/deposit/__builders__/deposit-test-container.builder";
import {
    type CsgDepositWsClientFakeAdapter,
    DEPOSITOR_ACCOUNT_ID,
} from "../../trading/deposit/external/ws/csgoempire/csg-deposit.ws-client.fake-adapter";
import { projectionOf } from "./__builders__/saved-trade-record.builder";
import { withHistory } from "./reconcile-trades/__builders__/reconciled-records.builder";
import { mp7ActiveDeposit, mp7CapturedTradeStatuses } from "./__mocks__/mp7-captured-trade-statuses.mock";
import { mp7Deposit, mp7Withdrawal } from "../external/http/csgoempire/__mocks__/trades.mock";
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

const replayCaptures = async () => {
    container.get(DEPOSITS_WS_CONTROLLER);
    const wsClient = container.get(CSG_DEPOSIT_WS_CLIENT) as CsgDepositWsClientFakeAdapter;
    await mp7CapturedTradeStatuses().reduce<Promise<void>>(
        (previous, payload) => previous.then(() => wsClient.receive(TRADE_STATUS, payload)),
        Promise.resolve(),
    );
    await container.get(TRADE_RECORD_COMMAND_QUEUE).whenIdle();
};

const recordWholeCycle = async () => {
    const history = withHistory(container, {
        transactions: [purchaseTransaction()],
        withdrawals: [mp7Withdrawal()],
        deposits: [mp7Deposit()],
    });
    const reconciler = container.get(TRADES_RECONCILER);
    await reconciler.reconcile(DEPOSITOR_ACCOUNT_ID);
    await replayCaptures();
    history.append(partialCreditTransaction(), creditTransaction());
    await reconciler.reconcile(DEPOSITOR_ACCOUNT_ID);
};

let container: Container;

describe("Recording a real trade cycle through the reconciler and the captured deposit updates", () => {
    beforeEach(async () => {
        container = depositTestContainer({ deposits: [mp7ActiveDeposit()] });
        jest.spyOn(container.get(LOGGER), "log").mockImplementation(() => {});
        container.get(ASYNC_EVENT_BUS).addSubscribers(container.getAll(ASYNC_EVENT_LISTENER));
        await container
            .get(TRADE_RECORD_SYNC_CURSORS_DAO)
            .save({ accountId: DEPOSITOR_ACCOUNT_ID, lastSyncedAt: LONG_AGO, updatedAt: LONG_AGO });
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
        const errorSpy = jest.spyOn(container.get(LOGGER), "error").mockImplementation(() => {});

        await recordWholeCycle();

        expect(errorSpy).not.toHaveBeenCalled();
    });
});
