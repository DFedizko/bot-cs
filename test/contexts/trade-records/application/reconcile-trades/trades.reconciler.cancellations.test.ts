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
    auctionWin,
    cancelledWithdrawal,
    declinedBids,
    declinedAfterWinning,
    WITHDRAWAL_CANCELLED_AT,
    fixedPriceDeclined,
    REVERSED_AT,
    reversedPurchase,
    WON_DEPOSIT_ID,
    WON_AT,
    WON_PURCHASE_ID,
    wonWithdrawal,
} from "../../external/http/csgoempire/__mocks__/auction-purchases.mock";
import { ACCOUNT_ID } from "../../external/http/csgoempire/__mocks__/transactions.mock";
import { withHistory, wonOnItsWay } from "./__builders__/reconciled-records.builder";

const DAY_MS = 86_400_000;
const JUST_BOUGHT = WON_AT + 1;
const OVERDUE_LOOKUP = `withdrawal:${WON_PURCHASE_ID}`;
const WITHDRAWAL_LOOKUP = `withdrawal:${WON_DEPOSIT_ID}`;
const REFUNDED = [
    { invoices: "declined after winning", transactions: declinedAfterWinning() },
    { invoices: "reversed", transactions: reversedPurchase() },
    { invoices: "declined at a fixed price", transactions: fixedPriceDeclined() },
];

const reconcile = () => container.get(TRADES_RECONCILER).reconcile(ACCOUNT_ID);
const statuses = async () => (await projectionOf(container)).map(({ status }) => status);
const lookupsIn = (calls: string[]) => calls.filter((call) => call === WITHDRAWAL_LOOKUP);

let container: Container;

describe("TradesReconciler cancelled purchases", () => {
    beforeEach(() => {
        container = testContainer();
        jest.spyOn(container.get(CLOCK), "now").mockReturnValue(REVERSED_AT + DAY_MS);
    });

    it.each(REFUNDED)("Should cancel a record still on its way when its invoice is $invoices", async (refunded) => {
        withHistory(container, { transactions: refunded.transactions, withdrawals: [cancelledWithdrawal()] });
        await saved(container, wonOnItsWay());

        await reconcile();

        const last = (await container.get(TRADE_RECORD_EVENTS_DAO).readAll()).at(-1);
        expect({ statuses: await statuses(), at: last?.occurredAt }).toEqual({
            statuses: [TradeRecordStatus.CANCELLED],
            at: WITHDRAWAL_CANCELLED_AT,
        });
    });

    it("Should record a cancelled purchase it never knew, as cancelled", async () => {
        withHistory(container, { transactions: declinedAfterWinning(), withdrawals: [cancelledWithdrawal()] });

        await reconcile();

        expect(await statuses()).toEqual([TradeRecordStatus.CANCELLED]);
    });

    it("Should look a refunded purchase up once, however often it reconciles", async () => {
        const http = withHistory(container, {
            transactions: declinedAfterWinning(),
            withdrawals: [cancelledWithdrawal()],
        });
        await reconcile();

        await reconcile();

        expect(lookupsIn(http.calls)).toHaveLength(1);
    });

    it("Should look a refund up again while its purchase has not ended yet", async () => {
        const http = withHistory(container, { transactions: declinedAfterWinning(), withdrawals: [] });
        await reconcile();

        await reconcile();

        expect(lookupsIn(http.calls)).toHaveLength(2);
    });

    it("Should cancel a record stuck on its way whose refund is older than the last sync", async () => {
        withHistory(container, { transactions: [], withdrawals: [cancelledWithdrawal()] });
        await saved(container, wonOnItsWay());

        await reconcile();

        expect(await statuses()).toEqual([TradeRecordStatus.CANCELLED]);
    });

    it("Should receive a record stuck on its way whose trade did complete", async () => {
        withHistory(container, { withdrawals: [wonWithdrawal()] });
        await saved(container, wonOnItsWay());

        await reconcile();

        expect(await statuses()).toEqual([TradeRecordStatus.TRADE_LOCKED]);
    });

    it("Should keep a stuck record when the trade found under its id is another one", async () => {
        const unrelated = { ...cancelledWithdrawal(), id: WON_PURCHASE_ID + 1 };
        withHistory(container, { withdrawalsUnderDeposit: [[WON_PURCHASE_ID, unrelated]] });
        await saved(container, wonOnItsWay());

        await reconcile();

        expect(await statuses()).toEqual([TradeRecordStatus.RECEIVING]);
    });

    it("Should not spend a request on a purchase bought a moment ago", async () => {
        jest.spyOn(container.get(CLOCK), "now").mockReturnValue(JUST_BOUGHT);
        const http = withHistory(container, { withdrawals: [cancelledWithdrawal()] });
        await saved(container, wonOnItsWay());

        await reconcile();

        expect(http.calls).not.toContain(OVERDUE_LOOKUP);
    });

    it("Should not spend a request on a bid refunded while its auction was running", async () => {
        const http = withHistory(container, { transactions: declinedBids(), withdrawals: [cancelledWithdrawal()] });

        await reconcile();

        expect(lookupsIn(http.calls)).toEqual([]);
    });

    it("Should keep a purchase that stands after a declined invoice of the same item", async () => {
        const transactions = [...declinedAfterWinning(), auctionWin()];
        withHistory(container, { transactions, withdrawals: [wonWithdrawal()] });

        await reconcile();

        expect(await statuses()).toEqual([TradeRecordStatus.TRADE_LOCKED]);
    });
});
