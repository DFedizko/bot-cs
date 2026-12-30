import type { Logger } from "@/packages/application/logger";
import { TRADE_RECORD_LOG_EVENTS } from "../trade-record.log-events";
import type { TradeRecordRepository } from "../trade-record.repository";
import type { HistoricalInvoice } from "./trade-history.gateway";

type InvoiceDeposit = { depositId: number } | { reason: string };

export class InvoicesLog {
    private static readonly NOT_AN_ITEM = "not_an_item_trade";
    private static readonly NO_RECORD = "no_trade_record_holds_its_item";
    private static readonly LISTED_LATER = "listed_after_this_invoice";
    private readonly logged = new Set<string>();

    constructor(
        private readonly records: TradeRecordRepository.FindByAssetId,
        private readonly logger: Logger,
    ) {}

    async note(accountId: number, invoices: HistoricalInvoice[]): Promise<void> {
        await Promise.allSettled(invoices.map((invoice) => this.noteOnce(accountId, invoice)));
    }

    private async noteOnce(accountId: number, invoice: HistoricalInvoice): Promise<void> {
        const deposit = await this.depositOf(invoice);
        if (!this.claim(invoice, deposit)) return;
        const { kind, invoiceId, marketHashName } = invoice;
        this.logger.info(TRADE_RECORD_LOG_EVENTS.INVOICE_READ, {
            accountId,
            kind,
            invoiceId,
            ...deposit,
            marketHashName: marketHashName ?? undefined,
        });
    }

    private async depositOf({ depositId, assetId, datedAt }: HistoricalInvoice): Promise<InvoiceDeposit> {
        if (depositId !== null) return { depositId };
        if (assetId === null) return { reason: InvoicesLog.NOT_AN_ITEM };
        const record = (await this.records.findByAssetId(assetId))?.toPrimitives();
        if (!record || record.depositId === null) return { reason: InvoicesLog.NO_RECORD };
        if (record.listedAt !== null && record.listedAt > datedAt) return { reason: InvoicesLog.LISTED_LATER };
        return { depositId: record.depositId };
    }

    private claim({ kind, invoiceId }: HistoricalInvoice, deposit: InvoiceDeposit): boolean {
        const found = `${kind}:${invoiceId}`;
        const key = "reason" in deposit ? `${found}:${deposit.reason}` : found;
        if (this.logged.has(found) || this.logged.has(key)) return false;
        this.logged.add(key);
        return true;
    }
}
