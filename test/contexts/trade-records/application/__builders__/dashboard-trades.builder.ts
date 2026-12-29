import { TradeRecord } from "@/contexts/trade-records/domain/trade-record/trade-record";
import {
    ACCOUNT_ID,
    BOUGHT_AT,
    fact,
    MARKET_HASH_NAME,
} from "../../domain/trade-record/__builders__/trade-record-history.builder";
import { boughtRecord, receivedRecord } from "../../domain/trade-record/__builders__/trade-record.builder";

const HOUR_MS = 3_600_000;

export type DashboardTrade = {
    purchaseId: number;
    creditedAt: number;
    creditedCents: number;
    accountId?: number;
    purchaseCents?: number;
    boughtAt?: number;
};

const sellUpToCredit = (record: TradeRecord, id: number, creditedAt: number, creditedCents: number): TradeRecord => {
    const step = (name: string, hoursBefore: number) =>
        fact(`deposit:${id}:${name}`, creditedAt - hoursBefore * HOUR_MS);
    record.list(step("listed", 3), {
        depositId: id,
        assetId: String(id),
        listedCents: creditedCents,
        listedReferenceCents: null,
    });
    record.sell(step("sold", 2), creditedCents, null);
    record.startReversalWindow(step("reversible", 1), creditedAt);
    record.credit(step("credited", 0), creditedCents);
    return record;
};

export const creditedOn = ({
    purchaseId,
    creditedAt,
    creditedCents,
    accountId = ACCOUNT_ID,
    purchaseCents,
    boughtAt = BOUGHT_AT,
}: DashboardTrade): TradeRecord =>
    sellUpToCredit(
        receivedRecord({ purchaseId, accountId, ...(purchaseCents && { purchaseCents }) }, boughtAt),
        purchaseId,
        creditedAt,
        creditedCents,
    );

export const creditedWithoutCost = ({ purchaseId, creditedAt, creditedCents }: DashboardTrade): TradeRecord =>
    sellUpToCredit(
        TradeRecord.discover(
            { accountId: ACCOUNT_ID, marketHashName: MARKET_HASH_NAME, wearFloat: null },
            fact(`deposit:${purchaseId}:discovered`, BOUGHT_AT),
        ),
        purchaseId,
        creditedAt,
        creditedCents,
    );

export const openTrade = (purchaseId: number, purchaseCents: number, accountId = ACCOUNT_ID): TradeRecord =>
    boughtRecord({ purchaseId, purchaseCents, accountId });

export const cancelledTrade = (purchaseId: number, purchaseCents: number): TradeRecord => {
    const record = boughtRecord({ purchaseId, purchaseCents });
    record.cancel(fact(`purchase:${purchaseId}:cancelled`));
    return record;
};

export const openWithoutCost = (purchaseId: number): TradeRecord =>
    TradeRecord.discover(
        { accountId: ACCOUNT_ID, marketHashName: MARKET_HASH_NAME, wearFloat: null },
        fact(`deposit:${purchaseId}:discovered`, BOUGHT_AT),
    );
