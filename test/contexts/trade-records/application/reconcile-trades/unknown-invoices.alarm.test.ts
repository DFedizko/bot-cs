import type { Container } from "inversify";
import { alertsOf } from "@/__builders__/alerts.builder";
import { logged } from "@/__builders__/logged.builder";
import { testContainer } from "@/__builders__/test-container.builder";
import {
    TRADE_RECORD_ALERT,
    TRADE_RECORD_LOG_EVENTS,
} from "@/contexts/trade-records/application/trade-record.log-events";
import {
    TRADE_RECORD_REPOSITORY,
    TRADES_RECONCILER,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import type { Transaction } from "@/contexts/trade-records/infrastructure/http/csgoempire/get-transactions";
import { CLOCK } from "@/packages/external/di/packages.identifiers";
import { MP7_DEPOSIT_ID } from "../../external/http/csgoempire/__mocks__/trades.mock";
import {
    ACCOUNT_ID,
    MP7_ASSET_ID,
    MP7_CREDIT_INVOICE_ID,
    MP7_CREDITED_AT,
    MP7_NAME,
    pendingPurchaseTransaction,
    pendingSaleInvoice,
    processingPurchase,
    saleInvoice,
} from "../../external/http/csgoempire/__mocks__/transactions.mock";
import { saved } from "../__builders__/saved-trade-record.builder";
import { mp7Listed, withHistory } from "./__builders__/reconciled-records.builder";

const OTHER_INVOICE_ID = MP7_CREDIT_INVOICE_ID + 1;
const NEW_STATUS = { status: 999, status_name: "Something New" };
const NEWER_STATUS = { status: 998, status_name: "Something Newer" };

const reconcile = () => container.get(TRADES_RECONCILER).reconcile(ACCOUNT_ID);
const alerts = () => alertsOf(container, TRADE_RECORD_ALERT);
const reconcileEach = (...reads: Transaction[][]) => {
    const history = withHistory(container, {});
    return reads.reduce<Promise<void>>(async (previous, transactions) => {
        await previous;
        history.replaceWith(...transactions);
        await reconcile();
    }, Promise.resolve());
};

let container: Container;

describe("UnknownInvoicesAlarm", () => {
    beforeEach(() => {
        container = testContainer();
        jest.spyOn(container.get(CLOCK), "now").mockReturnValue(MP7_CREDITED_AT);
    });

    it("Should alert an invoice status it does not know, with the deposit its item was listed on", async () => {
        await saved(container, mp7Listed());

        await reconcileEach([saleInvoice(NEW_STATUS, MP7_CREDITED_AT)]);

        expect(alerts()).toEqual([
            {
                level: "error",
                event: TRADE_RECORD_LOG_EVENTS.UNKNOWN_INVOICE,
                fields: {
                    accountId: ACCOUNT_ID,
                    kind: "deposit",
                    invoiceId: MP7_CREDIT_INVOICE_ID,
                    depositId: MP7_DEPOSIT_ID,
                    assetId: String(MP7_ASSET_ID),
                    marketHashName: MP7_NAME,
                    status: NEW_STATUS.status,
                    statusName: NEW_STATUS.status_name,
                    alert: TRADE_RECORD_ALERT,
                },
            },
        ]);
    });

    it("Should alert once per invoice and status, however often it is read", async () => {
        const invoice = saleInvoice(NEW_STATUS, MP7_CREDITED_AT);

        await reconcileEach([invoice], [invoice]);

        expect(alerts()).toHaveLength(1);
    });

    it("Should alert once an invoice paid in two parts", async () => {
        const parts = [saleInvoice(NEW_STATUS, MP7_CREDITED_AT - 1), saleInvoice(NEW_STATUS, MP7_CREDITED_AT)];

        await reconcileEach(parts);

        expect(alerts()).toHaveLength(1);
    });

    it("Should alert again for another status or another invoice", async () => {
        await reconcileEach(
            [saleInvoice(NEW_STATUS, MP7_CREDITED_AT)],
            [saleInvoice(NEWER_STATUS, MP7_CREDITED_AT)],
            [saleInvoice(NEWER_STATUS, MP7_CREDITED_AT, OTHER_INVOICE_ID)],
        );

        expect(alerts()).toHaveLength(3);
    });

    it("Should still alert, without the deposit, and finish the run when its record cannot be read", async () => {
        const records = container.get(TRADE_RECORD_REPOSITORY);
        jest.spyOn(records, "findByAssetId").mockRejectedValue(new Error("database is locked"));

        await reconcileEach([saleInvoice(NEW_STATUS, MP7_CREDITED_AT)]);

        expect({
            deposits: alerts().map(({ fields }) => fields.depositId),
            runs: logged(container).entriesOf(TRADE_RECORD_LOG_EVENTS.RECONCILED).length,
        }).toEqual({ deposits: [null], runs: 1 });
    });

    it("Should never alert the statuses of a normal pending trade", async () => {
        await reconcileEach([
            pendingPurchaseTransaction(MP7_CREDITED_AT),
            processingPurchase(MP7_CREDITED_AT),
            pendingSaleInvoice(MP7_CREDITED_AT),
        ]);

        expect(alerts()).toEqual([]);
    });
});
