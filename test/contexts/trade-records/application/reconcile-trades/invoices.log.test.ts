import type { Container } from "inversify";
import { logged } from "@/__builders__/logged.builder";
import { testContainer } from "@/__builders__/test-container.builder";
import { TRADE_RECORD_LOG_EVENTS } from "@/contexts/trade-records/application/trade-record.log-events";
import {
    TRADE_RECORD_REPOSITORY,
    TRADES_RECONCILER,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import type { Transaction } from "@/contexts/trade-records/infrastructure/http/csgoempire/get-transactions";
import { CLOCK } from "@/packages/external/di/packages.identifiers";
import { declinedAfterWinning, WON_DEPOSIT_ID } from "../../external/http/csgoempire/__mocks__/auction-purchases.mock";
import {
    MP7_DEPOSIT_ID,
    MP7_LISTED_AT,
    mp7Deposit,
    mp7Withdrawal,
} from "../../external/http/csgoempire/__mocks__/trades.mock";
import {
    ACCOUNT_ID,
    creditTransaction,
    MP7_CREDIT_INVOICE_ID,
    MP7_CREDITED_AT,
    MP7_ITEM_ID_WHEN_BOUGHT,
    MP7_NAME,
    MP7_PURCHASE_INVOICE_ID,
    partialCreditTransaction,
    pendingPurchaseTransaction,
    pendingSaleInvoice,
    purchaseTransaction,
    tipTransaction,
} from "../../external/http/csgoempire/__mocks__/transactions.mock";
import { saved } from "../__builders__/saved-trade-record.builder";
import { mp7BoughtByBot, mp7Credited, mp7Listed, withHistory } from "./__builders__/reconciled-records.builder";

const SALE_LINE = {
    accountId: ACCOUNT_ID,
    kind: "deposit",
    invoiceId: MP7_CREDIT_INVOICE_ID,
    depositId: MP7_DEPOSIT_ID,
    marketHashName: MP7_NAME,
};
const PURCHASE_LINE = {
    accountId: ACCOUNT_ID,
    kind: "withdrawal",
    invoiceId: MP7_PURCHASE_INVOICE_ID,
    depositId: MP7_ITEM_ID_WHEN_BOUGHT,
};
const NO_RECORD = "no_trade_record_holds_its_item";
const LISTED_LATER = "listed_after_this_invoice";
const NOT_AN_ITEM = "not_an_item_trade";

const depositWithoutItem = (): Transaction => {
    const sale = creditTransaction();
    return { ...sale, data: { ...sale.data, metadata: {} } } as unknown as Transaction;
};
const reconcile = () => container.get(TRADES_RECONCILER).reconcile(ACCOUNT_ID);
const reconcileOnly = (...transactions: Transaction[]) => {
    withHistory(container, { transactions, deposits: [mp7Deposit()], withdrawals: [mp7Withdrawal()] });
    return reconcile();
};
const lines = () =>
    logged(container)
        .entriesOf(TRADE_RECORD_LOG_EVENTS.INVOICE_READ)
        .map(({ fields }) => fields);

let container: Container;

describe("InvoicesLog", () => {
    beforeEach(() => {
        container = testContainer();
        jest.spyOn(container.get(CLOCK), "now").mockReturnValue(MP7_CREDITED_AT);
    });

    it("Should log the deposit of a sale already recorded live, up to its credit", async () => {
        await saved(container, mp7Credited());

        await reconcileOnly(creditTransaction());

        expect(lines()).toEqual([SALE_LINE]);
    });

    it("Should log the deposit of a direct purchase already recorded live", async () => {
        await saved(container, mp7BoughtByBot());

        await reconcileOnly(purchaseTransaction({ at: MP7_CREDITED_AT }));

        expect(lines()).toEqual([PURCHASE_LINE]);
    });

    it.each([
        ["still in its reversal window", pendingSaleInvoice(MP7_CREDITED_AT)],
        ["whose payment is still blocked", creditTransaction({ stillBlocked: true })],
    ])("Should log the deposit of a sale %s, before it is paid", async (_, invoice) => {
        await saved(container, mp7Listed());

        await reconcileOnly(invoice);

        expect(lines()).toEqual([SALE_LINE]);
    });

    it("Should log an invoice once, however many payments it has and however often it is read", async () => {
        await saved(container, mp7Listed());
        await reconcileOnly(partialCreditTransaction(), creditTransaction(), pendingPurchaseTransaction(MP7_LISTED_AT));

        await reconcile();

        expect(lines().map(({ invoiceId }) => invoiceId)).toEqual([MP7_PURCHASE_INVOICE_ID, MP7_CREDIT_INVOICE_ID]);
    });

    it("Should log a refunded bid once, with its deposit", async () => {
        const refunded = declinedAfterWinning();

        await reconcileOnly(...refunded);

        expect(lines()).toEqual([expect.objectContaining({ depositId: WON_DEPOSIT_ID })]);
    });

    it("Should say why when no trade record holds the item of a sale", async () => {
        await reconcileOnly(creditTransaction());

        expect(lines()).toEqual([{ ...SALE_LINE, depositId: undefined, reason: NO_RECORD }]);
    });

    it("Should not guess the deposit of a sale made before the item was listed again", async () => {
        await saved(container, mp7Listed());

        await reconcileOnly(pendingSaleInvoice(MP7_LISTED_AT - 1));

        expect(lines()).toEqual([{ ...SALE_LINE, depositId: undefined, reason: LISTED_LATER }]);
    });

    it("Should say when a deposit isn't the sale of an item", async () => {
        await reconcileOnly(depositWithoutItem());

        expect(lines()).toEqual([expect.objectContaining({ reason: NOT_AN_ITEM })]);
    });

    it("Should log the deposit of a sale as soon as a trade record holds its item", async () => {
        await reconcileOnly(pendingSaleInvoice(MP7_CREDITED_AT));
        await saved(container, mp7Listed());

        await reconcile();

        expect(lines().map(({ depositId }) => depositId)).toEqual([undefined, MP7_DEPOSIT_ID]);
    });

    it("Should finish the run and try again later when the trade record can't be read", async () => {
        await saved(container, mp7Listed());
        const records = container.get(TRADE_RECORD_REPOSITORY);
        jest.spyOn(records, "findByAssetId").mockRejectedValueOnce(new Error("database is locked"));
        await reconcileOnly(pendingSaleInvoice(MP7_CREDITED_AT));

        await reconcile();

        expect({
            lines: lines(),
            runs: logged(container).entriesOf(TRADE_RECORD_LOG_EVENTS.RECONCILED).length,
        }).toEqual({ lines: [SALE_LINE], runs: 2 });
    });

    it("Should ignore a transaction that has no invoice", async () => {
        await reconcileOnly(tipTransaction());

        expect(lines()).toEqual([]);
    });
});
