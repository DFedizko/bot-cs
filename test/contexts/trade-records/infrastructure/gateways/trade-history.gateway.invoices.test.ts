import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import {
    CSG_TRADE_HISTORY_HTTP,
    TRADE_HISTORY_GATEWAY,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import type { Transaction } from "@/contexts/trade-records/infrastructure/http/csgoempire/get-transactions";
import { CsgTradeHistoryHttpFakeAdapter } from "../../external/http/csgoempire/csg-trade-history.http.fake-adapter";
import {
    auctionWin,
    declinedBids,
    reversedPurchase,
} from "../../external/http/csgoempire/__mocks__/auction-purchases.mock";
import { MP7_DEPOSIT_ID, mp7Deposit } from "../../external/http/csgoempire/__mocks__/trades.mock";
import {
    completeSaleInvoice,
    creditTransaction,
    MP7_ASSET_ID,
    MP7_CREDIT_INVOICE_ID,
    MP7_CREDITED_AT,
    MP7_ITEM_ID_WHEN_BOUGHT,
    MP7_NAME,
    MP7_PURCHASE_INVOICE_ID,
    pendingPurchaseTransaction,
    pendingSaleInvoice,
    processingPurchase,
    purchaseTransaction,
    saleInvoice,
    tipTransaction,
} from "../../external/http/csgoempire/__mocks__/transactions.mock";

const LONG_AGO = 0;
const DAY_MS = 86_400_000;
const SOLD_AT = MP7_CREDITED_AT - 7 * DAY_MS;
const NEW_STATUS = { status: 999, status_name: "Something New" };
const DECLINED = { status: 301, status_name: "Declined" };
const REVERSAL_DONE = { status: 403, status_name: "Reversal Done (Cancelable)" };
const SENT = { status: 5, status_message: "Sent" };
const CREDITED = { status: 10, status_message: "Credited" };

const read = (...transactions: Transaction[]) => {
    container
        .rebind(CSG_TRADE_HISTORY_HTTP)
        .toConstantValue(new CsgTradeHistoryHttpFakeAdapter({ transactions, deposits: [] }));
    return container.get(TRADE_HISTORY_GATEWAY).readSince(LONG_AGO);
};
const saleOf = (deposit: ReturnType<typeof mp7Deposit>) => {
    container
        .rebind(CSG_TRADE_HISTORY_HTTP)
        .toConstantValue(new CsgTradeHistoryHttpFakeAdapter({ deposits: [deposit] }));
    return container.get(TRADE_HISTORY_GATEWAY).findSale(MP7_DEPOSIT_ID);
};
const refundedSale = (): Transaction => {
    const sale = creditTransaction({ at: SOLD_AT, stillBlocked: true });
    const payment = { ...sale.data.metadata.partial_payment, refunded_at: "2026-12-03 10:00:00" };
    const metadata = { ...sale.data.metadata, partial_payment: payment };
    return { ...sale, data: { ...sale.data, metadata } } as Transaction;
};
const depositWithoutItem = (): Transaction => {
    const sale = creditTransaction();
    return { ...sale, data: { ...sale.data, metadata: {} } } as unknown as Transaction;
};
const unknownPurchase = () => {
    const purchase = purchaseTransaction({ at: SOLD_AT });
    return { ...purchase, data: { ...purchase.data, ...NEW_STATUS } };
};

let container: Container;

describe("TradeHistoryGatewayCsgAdapter invoices", () => {
    beforeEach(() => {
        container = testContainer();
    });

    describe("Cursor", () => {
        it("Should not sync past a sale still in its reversal window", async () => {
            const { syncedUntil } = await read(pendingSaleInvoice(SOLD_AT), tipTransaction(), creditTransaction());

            expect(syncedUntil).toBe(SOLD_AT);
        });

        it("Should not sync past a purchase still processing, nor count it as bought", async () => {
            const { syncedUntil, purchases } = await read(processingPurchase(SOLD_AT), tipTransaction());

            expect({ syncedUntil, purchases }).toEqual({ syncedUntil: SOLD_AT, purchases: [] });
        });

        it("Should not sync past a sale whose payment is still blocked", async () => {
            const blocked = creditTransaction({ at: SOLD_AT, stillBlocked: true });

            const { syncedUntil } = await read(blocked, purchaseTransaction({ at: MP7_CREDITED_AT }));

            expect(syncedUntil).toBe(SOLD_AT);
        });

        it("Should sync past a sale whose blocked payment was refunded, without crediting it", async () => {
            const { syncedUntil, credits } = await read(refundedSale(), purchaseTransaction({ at: MP7_CREDITED_AT }));

            expect({ syncedUntil, credits }).toEqual({ syncedUntil: MP7_CREDITED_AT, credits: [] });
        });

        it("Should ignore a deposit that is not the sale of an item", async () => {
            const { syncedUntil, credits } = await read(depositWithoutItem());

            expect({ syncedUntil, credits }).toEqual({ syncedUntil: MP7_CREDITED_AT, credits: [] });
        });

        it.each([DECLINED, REVERSAL_DONE])("Should sync past a sale that ended as $status_name", async (state) => {
            const { syncedUntil } = await read(
                saleInvoice(state, SOLD_AT),
                purchaseTransaction({ at: MP7_CREDITED_AT }),
            );

            expect(syncedUntil).toBe(MP7_CREDITED_AT);
        });

        it("Should not sync past a sale whose status it does not know", async () => {
            const { syncedUntil } = await read(
                saleInvoice(NEW_STATUS, SOLD_AT),
                purchaseTransaction({ at: MP7_CREDITED_AT }),
            );

            expect(syncedUntil).toBe(SOLD_AT);
        });
    });

    describe("Unknown statuses", () => {
        it("Should report a purchase invoice with a status it does not know", async () => {
            const { unknownInvoices } = await read(unknownPurchase());

            expect(unknownInvoices).toEqual([
                {
                    kind: "withdrawal",
                    invoiceId: MP7_PURCHASE_INVOICE_ID,
                    depositId: MP7_ITEM_ID_WHEN_BOUGHT,
                    assetId: null,
                    marketHashName: null,
                    status: NEW_STATUS.status,
                    statusName: NEW_STATUS.status_name,
                },
            ]);
        });

        it("Should report a sale invoice with its item, as it names no deposit", async () => {
            const { unknownInvoices } = await read(saleInvoice(NEW_STATUS, SOLD_AT));

            expect(unknownInvoices).toEqual([
                {
                    kind: "deposit",
                    invoiceId: MP7_CREDIT_INVOICE_ID,
                    depositId: null,
                    assetId: String(MP7_ASSET_ID),
                    marketHashName: MP7_NAME,
                    status: NEW_STATUS.status,
                    statusName: NEW_STATUS.status_name,
                },
            ]);
        });

        it("Should know every status CSGOEmpire has shown, the pending ones too", async () => {
            const { unknownInvoices } = await read(
                pendingPurchaseTransaction(SOLD_AT),
                processingPurchase(SOLD_AT),
                auctionWin(),
                purchaseTransaction(),
                ...declinedBids(),
                ...reversedPurchase(),
                pendingSaleInvoice(SOLD_AT),
                completeSaleInvoice(MP7_CREDITED_AT),
                tipTransaction(),
            );

            expect(unknownInvoices).toEqual([]);
        });
    });

    describe("When a sale was completed", () => {
        it("Should date a credited sale when CSGOEmpire last updated it", async () => {
            const sale = await saleOf(mp7Deposit({ ...CREDITED, updated_at: "2026-10-30 10:44:29" }));

            expect(sale?.completedAt).toBe(Date.parse("2026-10-30T10:44:29Z"));
        });

        it("Should leave it unknown while the sale is not completed", async () => {
            const sale = await saleOf(mp7Deposit(SENT));

            expect(sale?.completedAt).toBeNull();
        });
    });
});
