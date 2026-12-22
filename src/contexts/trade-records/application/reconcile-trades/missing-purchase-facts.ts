import type { Command } from "@/packages/building-blocks/command";
import { TradeRecordStatus } from "../../domain/trade-record/trade-record-status";
import type { TradeRecord } from "../../domain/trade-record/trade-record";
import { RecordPurchaseCommand } from "../record-purchase/record-purchase.command";
import { RecordAboveRecommendedCommand } from "../record-above-recommended/record-above-recommended.command";
import { RecordReceiptCommand } from "../record-receipt/record-receipt.command";
import type { TradeRecordRepository } from "../trade-record.repository";
import type { FailedPurchasesDao } from "./failed-purchases.dao";
import type { HistoricalPurchase } from "./trade-history.gateway";

export class MissingPurchaseFacts {
    private static readonly AWAITING_RECEIPT = [TradeRecordStatus.BOUGHT, TradeRecordStatus.RECEIVING];
    private static readonly UNKNOWN_TRADE_LOCK_END = null;

    constructor(
        private readonly records: TradeRecordRepository.FindByPurchaseId,
        private readonly failedPurchases: FailedPurchasesDao,
    ) {}

    async of(accountId: number, purchase: HistoricalPurchase): Promise<Command[]> {
        const record = await this.records.findByPurchaseId(purchase.purchaseId);
        if (!record && (await this.failedPurchases.holds(purchase.purchaseId))) return [];
        return [
            ...(record ? [] : [this.purchaseOf(accountId, purchase)]),
            ...(this.lacksAboveRecommended(record) ? this.aboveRecommendedOf(purchase) : []),
            ...(this.awaitsReceipt(record) ? this.receiptOf(purchase) : []),
        ];
    }

    private purchaseOf(accountId: number, purchase: HistoricalPurchase): Command {
        return new RecordPurchaseCommand({
            accountId,
            purchaseId: purchase.purchaseId,
            depositId: purchase.depositId,
            marketHashName: purchase.marketHashName,
            purchaseCents: purchase.purchaseCents,
            recommendedCents: purchase.recommendedCents,
            wearFloat: purchase.wearFloat,
            at: purchase.boughtAt,
        });
    }

    private lacksAboveRecommended(record: TradeRecord | undefined): boolean {
        return !record || record.toPrimitives().aboveRecommendedBps === null;
    }

    private aboveRecommendedOf({ purchaseId, aboveRecommendedBps, boughtAt }: HistoricalPurchase): Command[] {
        if (aboveRecommendedBps === null) return [];
        return [new RecordAboveRecommendedCommand({ purchaseId, aboveRecommendedBps, at: boughtAt })];
    }

    private awaitsReceipt(record: TradeRecord | undefined): boolean {
        return !record || MissingPurchaseFacts.AWAITING_RECEIPT.includes(record.getStatus());
    }

    private receiptOf({ purchaseId, receivedAt }: HistoricalPurchase): Command[] {
        if (receivedAt === null) return [];
        const tradeLockEndsAt = MissingPurchaseFacts.UNKNOWN_TRADE_LOCK_END;
        return [new RecordReceiptCommand({ purchaseId, tradeLockEndsAt, at: receivedAt })];
    }
}
