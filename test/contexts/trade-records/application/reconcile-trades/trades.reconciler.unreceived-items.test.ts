import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { CLOCK } from "@/packages/external/di/packages.identifiers";
import {
    TRADE_RECORD_EVENTS_DAO,
    TRADES_RECONCILER,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import { projectionOf, saved } from "../__builders__/saved-trade-record.builder";
import {
    acceptedWithdrawal,
    auctionWin,
    DISPUTE_REFUNDED_AT,
    disputedWithdrawal,
    HANDED_OVER_AT,
    neverSentSettled,
    neverSentWithdrawal,
    refundedWin,
    PROTECTION_ENDS_AT,
    wonWithdrawal,
} from "../../external/http/csgoempire/__mocks__/auction-purchases.mock";
import { ACCOUNT_ID } from "../../external/http/csgoempire/__mocks__/transactions.mock";
import { withHistory, wonOnItsWay } from "./__builders__/reconciled-records.builder";

const DAY_MS = 86_400_000;
const JUST_REFUNDED = DISPUTE_REFUNDED_AT + 1;
const RECEIVED = "trade_record.received";
const REVERSED = "trade_record.reversed";
const NEVER_SENT_TRADES = [
    { trade: "in its reversal window", withdrawal: neverSentWithdrawal() },
    { trade: "completed", withdrawal: neverSentSettled() },
];
const RECEIVED_TRADES = [
    { trade: "verified as accepted", withdrawal: acceptedWithdrawal() },
    { trade: "without a verification", withdrawal: wonWithdrawal() },
];

const reconcile = () => container.get(TRADES_RECONCILER).reconcile(ACCOUNT_ID);
const eventNames = async () => (await container.get(TRADE_RECORD_EVENTS_DAO).readAll()).map((event) => event.eventType);

let container: Container;

describe("TradesReconciler unreceived items", () => {
    beforeEach(() => {
        container = testContainer();
        jest.spyOn(container.get(CLOCK), "now").mockReturnValue(PROTECTION_ENDS_AT + DAY_MS);
    });

    it.each(NEVER_SENT_TRADES)("Should keep as arriving a never sent item $trade", async ({ withdrawal }) => {
        withHistory(container, { transactions: [auctionWin()], withdrawals: [withdrawal] });

        await reconcile();

        const [row] = await projectionOf(container);
        expect(row).toMatchObject({ status: TradeRecordStatus.RECEIVING, receivedAt: null });
    });

    it("Should record no receipt for a stuck record whose item was never sent", async () => {
        withHistory(container, { withdrawals: [neverSentWithdrawal()] });
        await saved(container, wonOnItsWay());

        await reconcile();

        expect(await eventNames()).not.toContain(RECEIVED);
    });

    it.each(RECEIVED_TRADES)("Should record the receipt of a trade $trade", async ({ withdrawal }) => {
        withHistory(container, { transactions: [auctionWin()], withdrawals: [withdrawal] });

        await reconcile();

        const [row] = await projectionOf(container);
        expect(row).toMatchObject({ status: TradeRecordStatus.TRADE_LOCKED, receivedAt: HANDED_OVER_AT });
    });

    it("Should cancel, not reverse, a never sent item once its dispute is refunded", async () => {
        jest.spyOn(container.get(CLOCK), "now").mockReturnValue(JUST_REFUNDED);
        const history = withHistory(container, {
            transactions: [auctionWin()],
            withdrawals: [neverSentWithdrawal()],
        });
        await reconcile();
        history.replaceWith(...refundedWin());
        history.knowWithdrawals(disputedWithdrawal());

        await reconcile();

        const [row] = await projectionOf(container);
        const names = await eventNames();
        expect({ status: row.status, received: names.includes(RECEIVED), reversed: names.includes(REVERSED) }).toEqual({
            status: TradeRecordStatus.CANCELLED,
            received: false,
            reversed: false,
        });
    });
});
