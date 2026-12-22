import type { Command } from "@/packages/building-blocks/command";
import { HELD_STATUSES, TradeRecordStatus } from "../../domain/trade-record/trade-record-status";
import type { TradeRecord } from "../../domain/trade-record/trade-record";
import { RecordPurchaseCommand } from "../record-purchase/record-purchase.command";
import { RecordAboveRecommendedCommand } from "../record-above-recommended/record-above-recommended.command";
import { RecordPurchaseReversalCommand } from "../record-purchase-reversal/record-purchase-reversal.command";
import { RecordReceiptCommand } from "../record-receipt/record-receipt.command";
import type { TradeRecordRepository } from "../trade-record.repository";
import type { FailedPurchasesDao } from "./failed-purchases.dao";
import type {
    HistoricalPurchase,
    PurchaseInvoice,
    PurchaseReversal,
    TradeHistoryGateway,
} from "./trade-history.gateway";

export class MissingPurchaseFacts {
    private static readonly AWAITING_RECEIPT = [TradeRecordStatus.BOUGHT, TradeRecordStatus.RECEIVING];
    private static readonly UNKNOWN_TRADE_LOCK_END = null;
    private readonly purchaseIds = new Map<number, number>();

    constructor(
        private readonly records: TradeRecordRepository.FindByPurchaseId,
        private readonly failedPurchases: FailedPurchasesDao,
        private readonly history: TradeHistoryGateway.FindPurchase,
    ) {}

    async of(accountId: number, invoice: PurchaseInvoice): Promise<Command[]> {
        const purchaseId = this.purchaseIds.get(invoice.invoiceId);
        if (purchaseId === undefined) return this.lookUp(accountId, invoice);
        const record = await this.records.findByPurchaseId(purchaseId);
        if (!record && (await this.failedPurchases.holds(purchaseId))) return [];
        if (this.awaitsReceipt(record)) return this.lookUp(accountId, invoice);
        return this.aboveRecommendedOf(record, purchaseId, invoice);
    }

    async ofReversal({ invoiceId, depositId, reversedAt }: PurchaseReversal): Promise<Command[]> {
        const purchaseId =
            this.purchaseIds.get(invoiceId) ?? (await this.findPurchase(invoiceId, depositId))?.purchaseId;
        if (purchaseId === undefined) return [];
        const record = await this.records.findByPurchaseId(purchaseId);
        if (!record || !HELD_STATUSES.includes(record.getStatus())) return [];
        return [new RecordPurchaseReversalCommand({ purchaseId, at: reversedAt })];
    }

    private async lookUp(accountId: number, invoice: PurchaseInvoice): Promise<Command[]> {
        const purchase = await this.findPurchase(invoice.invoiceId, invoice.depositId);
        if (!purchase) return [];
        const record = await this.records.findByPurchaseId(purchase.purchaseId);
        if (!record && (await this.failedPurchases.holds(purchase.purchaseId))) return [];
        return [
            ...(record ? [] : [this.purchaseOf(accountId, purchase, invoice)]),
            ...this.aboveRecommendedOf(record, purchase.purchaseId, invoice),
            ...(this.awaitsReceipt(record) ? this.receiptOf(purchase) : []),
        ];
    }

    private async findPurchase(invoiceId: number, depositId: number): Promise<HistoricalPurchase | undefined> {
        const purchase = await this.history.findPurchase(depositId);
        if (purchase) this.purchaseIds.set(invoiceId, purchase.purchaseId);
        return purchase;
    }

    private purchaseOf(accountId: number, purchase: HistoricalPurchase, { boughtAt }: PurchaseInvoice): Command {
        return new RecordPurchaseCommand({
            accountId,
            purchaseId: purchase.purchaseId,
            depositId: purchase.depositId,
            marketHashName: purchase.marketHashName,
            purchaseCents: purchase.purchaseCents,
            recommendedCents: purchase.recommendedCents,
            wearFloat: purchase.wearFloat,
            at: boughtAt,
        });
    }

    private aboveRecommendedOf(
        record: TradeRecord | undefined,
        purchaseId: number,
        { aboveRecommendedBps, boughtAt }: PurchaseInvoice,
    ): Command[] {
        if (aboveRecommendedBps === null || this.knowsAboveRecommended(record)) return [];
        return [new RecordAboveRecommendedCommand({ purchaseId, aboveRecommendedBps, at: boughtAt })];
    }

    private knowsAboveRecommended(record: TradeRecord | undefined): boolean {
        return record !== undefined && record.toPrimitives().aboveRecommendedBps !== null;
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
