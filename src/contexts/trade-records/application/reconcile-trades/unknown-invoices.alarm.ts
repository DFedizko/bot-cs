import type { Logger } from "@/packages/application/logger";
import { TRADE_RECORD_ALERT, TRADE_RECORD_LOG_EVENTS } from "../trade-record.log-events";
import type { TradeRecordRepository } from "../trade-record.repository";
import type { UnknownInvoice } from "./trade-history.gateway";

export class UnknownInvoicesAlarm {
    private readonly alerted = new Set<string>();

    constructor(
        private readonly records: TradeRecordRepository.FindByAssetId,
        private readonly logger: Logger,
    ) {}

    async raise(accountId: number, invoices: UnknownInvoice[]): Promise<void> {
        await Promise.all(
            invoices.filter((invoice) => this.claim(invoice)).map((invoice) => this.alert(accountId, invoice)),
        );
    }

    private claim({ kind, invoiceId, status }: UnknownInvoice): boolean {
        const key = `${kind}:${invoiceId}:${status}`;
        if (this.alerted.has(key)) return false;
        this.alerted.add(key);
        return true;
    }

    private async alert(accountId: number, invoice: UnknownInvoice): Promise<void> {
        this.logger.error(TRADE_RECORD_LOG_EVENTS.UNKNOWN_INVOICE, {
            accountId,
            ...invoice,
            depositId: invoice.depositId ?? (await this.depositOf(invoice)),
            alert: TRADE_RECORD_ALERT,
        });
    }

    private async depositOf({ assetId }: UnknownInvoice): Promise<number | null> {
        if (assetId === null) return null;
        const record = await this.records.findByAssetId(assetId).catch(() => undefined);
        return record?.toPrimitives().depositId ?? null;
    }
}
