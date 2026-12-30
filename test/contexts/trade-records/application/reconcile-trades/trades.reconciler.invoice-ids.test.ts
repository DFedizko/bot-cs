import type { Container } from "inversify";
import { logged } from "@/__builders__/logged.builder";
import { testContainer } from "@/__builders__/test-container.builder";
import { TRADE_RECORD_LOG_EVENTS } from "@/contexts/trade-records/application/trade-record.log-events";
import { TRADES_RECONCILER } from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { CLOCK } from "@/packages/external/di/packages.identifiers";
import { saved } from "../__builders__/saved-trade-record.builder";
import {
    mp7BoughtByBot,
    mp7Listed,
    withHistory,
    wonByBot,
    wonOnItsWay,
} from "./__builders__/reconciled-records.builder";
import { MP7_DEPOSIT_ID, mp7Deposit, mp7Withdrawal } from "../../external/http/csgoempire/__mocks__/trades.mock";
import {
    cancelledWithdrawal,
    REVERSED_AT,
    reversedPurchase,
    WON_DEPOSIT_ID,
    wonWithdrawal,
} from "../../external/http/csgoempire/__mocks__/auction-purchases.mock";
import {
    ACCOUNT_ID,
    creditTransaction,
    MP7_CREDITED_AT,
    MP7_ITEM_ID_WHEN_BOUGHT,
    purchaseTransaction,
} from "../../external/http/csgoempire/__mocks__/transactions.mock";

const DISPUTED = { status: 11, status_message: "Disputed" };
const reconcile = () => container.get(TRADES_RECONCILER).reconcile(ACCOUNT_ID);
const factNamed = (name: string) =>
    logged(container)
        .entriesOf(TRADE_RECORD_LOG_EVENTS.FACT_SAVED)
        .find(({ fields }) => fields.fact === name)?.fields;

let container: Container;

describe("TradesReconciler", () => {
    beforeEach(() => {
        container = testContainer();
        jest.spyOn(container.get(CLOCK), "now").mockReturnValue(MP7_CREDITED_AT);
    });

    describe("Invoice ids", () => {
        it("Should log a purchase found in the history with its invoice, beside its deposit", async () => {
            const transaction = purchaseTransaction({ at: MP7_CREDITED_AT });
            withHistory(container, { transactions: [transaction], withdrawals: [mp7Withdrawal()] });

            await reconcile();

            expect(factNamed("opened")).toMatchObject({
                invoiceId: transaction.data.id,
                depositId: MP7_ITEM_ID_WHEN_BOUGHT,
            });
        });

        it.each(["above_recommended_reported", "received"])(
            "Should log the %s fact of a purchase it already knew with its invoice, beside its deposit",
            async (fact) => {
                const transaction = purchaseTransaction({ at: MP7_CREDITED_AT });
                withHistory(container, { transactions: [transaction], withdrawals: [mp7Withdrawal()] });
                await saved(container, mp7BoughtByBot());

                await reconcile();

                expect(factNamed(fact)).toMatchObject({
                    invoiceId: transaction.data.id,
                    depositId: MP7_ITEM_ID_WHEN_BOUGHT,
                });
            },
        );

        it.each(["sold", "delivered", "reversal_window_started", "credited"])(
            "Should log the %s fact of a sale found in the history with its invoice, beside its deposit",
            async (fact) => {
                const transaction = creditTransaction();
                withHistory(container, { transactions: [transaction], deposits: [mp7Deposit()] });
                await saved(container, mp7Listed());

                await reconcile();

                expect(factNamed(fact)).toMatchObject({
                    invoiceId: transaction.data.id,
                    depositId: MP7_DEPOSIT_ID,
                });
            },
        );

        it("Should log a disputed sale found in the history with its invoice, beside its deposit", async () => {
            const transaction = creditTransaction();
            withHistory(container, { transactions: [transaction], deposits: [{ ...mp7Deposit(), ...DISPUTED }] });
            await saved(container, mp7Listed());

            await reconcile();

            expect(factNamed("disputed")).toMatchObject({
                invoiceId: transaction.data.id,
                depositId: MP7_DEPOSIT_ID,
            });
        });

        it.each([
            { fact: "cancelled", withdrawal: cancelledWithdrawal, record: wonOnItsWay },
            { fact: "reversed", withdrawal: wonWithdrawal, record: wonByBot },
        ])("Should log a $fact purchase with its invoice, beside its deposit", async ({ fact, withdrawal, record }) => {
            jest.spyOn(container.get(CLOCK), "now").mockReturnValue(REVERSED_AT);
            const transactions = reversedPurchase();
            withHistory(container, { transactions, withdrawals: [withdrawal()] });
            await saved(container, record());

            await reconcile();

            expect(factNamed(fact)).toMatchObject({
                invoiceId: transactions[0].data.id,
                depositId: WON_DEPOSIT_ID,
            });
        });

        it("Should log the invoice of a credit no trade record holds", async () => {
            const transaction = creditTransaction();
            withHistory(container, { transactions: [transaction] });

            await reconcile();

            const [unknown] = logged(container).entriesOf(TRADE_RECORD_LOG_EVENTS.UNKNOWN_CREDIT);
            expect(unknown.fields).toMatchObject({ invoiceId: transaction.data.id });
        });
    });
});
