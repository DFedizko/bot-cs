// Docs: https://docs.csgoempire.com/reference/transaction-history.md, checked 2026-12-25. Invoice statuses: production.
import type { Transaction } from "@/contexts/trade-records/infrastructure/http/csgoempire/get-transactions";
import {
    creditTransaction,
    purchaseTransaction,
} from "@/contexts/trade-records/external/http/csgoempire/__mocks__/transactions.mock";
import type { TradeWithdrawal } from "@/contexts/delivery/infrastructure/http/csgoempire/types/trade-withdrawal";
import type { CsgSaleFake } from "./csg-sale.fake";

const CANCELED = 8;
const HELD = { status: 205, status_name: "Awaiting Reversal Window" } as const;
const DECLINED = { status: 301, status_name: "Declined" } as const;
const MS_PER_SECOND = 1000;
const timeOf = (date: string): number => Date.parse(`${date.replace(" ", "T")}Z`);

export const purchaseEntries = (trade: TradeWithdrawal): Transaction[] => {
    const at = timeOf(trade.created_at);
    const { id, item_id: itemId, item, status, total_value: cents, updated_at } = trade;
    const paid = purchaseTransaction({ itemId, at, cents, name: item.market_name });
    const invoice = { ...paid.data, id, ...(status === CANCELED ? DECLINED : HELD) };
    const debit = { ...paid, id, data: invoice };
    if (status !== CANCELED) return [debit];
    const refundedAt = timeOf(updated_at);
    return [{ ...debit, delta: cents, timestamp: refundedAt / MS_PER_SECOND, timestamp_raw: refundedAt }, debit];
};

export const saleEntries = ({ id, creditedAt, priceCents, item }: CsgSaleFake): Transaction[] => {
    if (creditedAt === undefined) return [];
    const credit = creditTransaction({ at: creditedAt, delta: priceCents, assetId: item.asset_id });
    const known = { item_id: item.id, expected_price: priceCents };
    const sold = { ...credit.data.metadata.item!, id: item.id, market_name: item.market_name };
    const metadata = { ...credit.data.metadata, ...known, item: sold };
    return [{ ...credit, id, type: `P2P Deposit - ${item.market_name}`, data: { ...credit.data, id, metadata } }];
};
