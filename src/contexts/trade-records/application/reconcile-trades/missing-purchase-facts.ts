import type { Command } from "@/packages/building-blocks/command";
import { ARRIVING_STATUSES, HELD_STATUSES } from "../../domain/trade-record/trade-record-status";
import type { TradeRecord } from "../../domain/trade-record/trade-record";
import { RecordPurchaseCommand, type RecordPurchaseProps } from "../record-purchase/record-purchase.command";
import { RecordAboveReferenceCommand } from "../record-above-reference/record-above-reference.command";
import { RecordPurchaseCancellationCommand } from "../record-purchase-cancellation/record-purchase-cancellation.command";
import { RecordPurchaseReversalCommand } from "../record-purchase-reversal/record-purchase-reversal.command";
import { RecordReceiptCommand } from "../record-receipt/record-receipt.command";
import type { TradeRecordRepository } from "../trade-record.repository";
import type { FailedPurchasesDao } from "./failed-purchases.dao";
import type { HistoricalPurchase, PurchaseInvoice, PurchaseRefund, TradeHistoryGateway } from "./trade-history.gateway";

export class MissingPurchaseFacts {
    private static readonly UNKNOWN_TRADE_LOCK_END = null;
    private readonly purchaseIds = new Map<number, number>();
    private readonly refunded = new Map<number, HistoricalPurchase>();

    constructor(
        private readonly records: TradeRecordRepository.FindByPurchaseId,
        private readonly failedPurchases: FailedPurchasesDao,
        private readonly history: TradeHistoryGateway.FindPurchase & TradeHistoryGateway.FindPurchaseById,
    ) {}

    async of(accountId: number, invoice: PurchaseInvoice): Promise<Command[]> {
        const purchaseId = this.purchaseIds.get(invoice.invoiceId);
        if (purchaseId === undefined) return this.lookUp(accountId, invoice);
        const record = await this.records.findByPurchaseId(purchaseId);
        if (!record && (await this.failedPurchases.holds(purchaseId))) return [];
        if (this.awaitsReceipt(record)) return this.lookUp(accountId, invoice);
        return this.aboveReferenceOf(record, purchaseId, invoice);
    }

    async ofRefund(accountId: number, refund: PurchaseRefund): Promise<Command[]> {
        const { invoiceId, depositId, refundedAt } = refund;
        const purchase = await this.refundedPurchase(refund);
        if (!purchase) return [];
        const record = await this.records.findByPurchaseId(purchase.purchaseId);
        if (record && !HELD_STATUSES.includes(record.getStatus())) return [];
        if (purchase.cancelledAt !== null)
            return this.cancellationOf(accountId, purchase, purchase.cancelledAt, invoiceId);
        if (!record || !refund.reversed) return [];
        const { purchaseId } = purchase;
        return [new RecordPurchaseReversalCommand({ purchaseId, depositId, invoiceId, at: refundedAt })];
    }

    async ofOverdue(accountId: number, purchaseId: number): Promise<Command[]> {
        const purchase = await this.history.findPurchaseById(purchaseId);
        if (!purchase) return [];
        if (purchase.cancelledAt === null) return this.receiptOf(purchase);
        return this.cancellationOf(accountId, purchase, purchase.cancelledAt);
    }

    private async refundedPurchase({
        invoiceId,
        depositId,
        reversed,
    }: PurchaseRefund): Promise<HistoricalPurchase | undefined> {
        const known = this.refunded.get(invoiceId);
        if (known) return known;
        const purchase = await this.findPurchase(invoiceId, depositId);
        if (purchase && (reversed || purchase.cancelledAt !== null)) this.refunded.set(invoiceId, purchase);
        return purchase;
    }

    private async cancellationOf(
        accountId: number,
        purchase: HistoricalPurchase,
        at: number,
        invoiceId?: number,
    ): Promise<Command[]> {
        if (await this.failedPurchases.holds(purchase.purchaseId)) return [];
        const props = this.propsOf(accountId, purchase, purchase.boughtAt);
        return [new RecordPurchaseCancellationCommand(props, at, invoiceId)];
    }

    private async lookUp(accountId: number, invoice: PurchaseInvoice): Promise<Command[]> {
        const purchase = await this.findPurchase(invoice.invoiceId, invoice.depositId);
        if (!purchase) return [];
        const record = await this.records.findByPurchaseId(purchase.purchaseId);
        if (!record && (await this.failedPurchases.holds(purchase.purchaseId))) return [];
        return [
            ...(record ? [] : [this.purchaseOf(accountId, purchase, invoice)]),
            ...this.aboveReferenceOf(record, purchase.purchaseId, invoice),
            ...(this.awaitsReceipt(record) ? this.receiptOf(purchase, invoice.invoiceId) : []),
        ];
    }

    private async findPurchase(invoiceId: number, depositId: number): Promise<HistoricalPurchase | undefined> {
        const purchase = await this.history.findPurchase(depositId);
        if (purchase) this.purchaseIds.set(invoiceId, purchase.purchaseId);
        return purchase;
    }

    private purchaseOf(accountId: number, purchase: HistoricalPurchase, invoice: PurchaseInvoice): Command {
        const { itemDetails } = purchase;
        const { invoiceId, boughtAt } = invoice;
        return new RecordPurchaseCommand({ ...this.propsOf(accountId, purchase, boughtAt), itemDetails, invoiceId });
    }

    private propsOf(accountId: number, purchase: HistoricalPurchase, at: number): RecordPurchaseProps {
        return {
            accountId,
            purchaseId: purchase.purchaseId,
            depositId: purchase.depositId,
            marketHashName: purchase.marketHashName,
            purchaseCents: purchase.purchaseCents,
            purchaseReferenceCents: purchase.purchaseReferenceCents,
            wearFloat: purchase.wearFloat,
            at,
        };
    }

    private aboveReferenceOf(
        record: TradeRecord | undefined,
        purchaseId: number,
        { invoiceId, depositId, aboveReferenceBps, boughtAt }: PurchaseInvoice,
    ): Command[] {
        if (aboveReferenceBps === null || this.knowsAboveReference(record)) return [];
        const reported = { purchaseId, depositId, invoiceId, aboveReferenceBps, at: boughtAt };
        return [new RecordAboveReferenceCommand(reported)];
    }

    private knowsAboveReference(record: TradeRecord | undefined): boolean {
        return record !== undefined && record.toPrimitives().aboveReferenceBps !== null;
    }

    private awaitsReceipt(record: TradeRecord | undefined): boolean {
        return !record || ARRIVING_STATUSES.includes(record.getStatus());
    }

    private receiptOf({ purchaseId, depositId, receivedAt }: HistoricalPurchase, invoiceId?: number): Command[] {
        if (receivedAt === null) return [];
        const tradeLockEndsAt = MissingPurchaseFacts.UNKNOWN_TRADE_LOCK_END;
        return [new RecordReceiptCommand({ purchaseId, depositId, invoiceId, tradeLockEndsAt, at: receivedAt })];
    }
}
