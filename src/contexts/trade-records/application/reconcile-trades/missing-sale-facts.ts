import { TRADE_RECORD_ALERT, TRADE_RECORD_LOG_EVENTS } from "../trade-record.log-events";
import type { Command } from "@/packages/building-blocks/command";
import type { Logger } from "@/packages/application/logger";
import { TradeRecordStatus } from "../../domain/trade-record/trade-record-status";
import type { TradeRecord } from "../../domain/trade-record/trade-record";
import { RecordSaleCommand } from "../record-sale/record-sale.command";
import { RecordDeliveryCommand } from "../record-delivery/record-delivery.command";
import { RecordReversalWindowCommand } from "../record-reversal-window/record-reversal-window.command";
import { RecordCreditCommand } from "../record-credit/record-credit.command";
import type { TradeRecordRepository } from "../trade-record.repository";
import type { HistoricalCredit, HistoricalSale, TradeHistoryGateway } from "./trade-history.gateway";

type Sale = { depositId: number; credit: HistoricalCredit; found: HistoricalSale | undefined };

export class MissingSaleFacts {
    private static readonly AWAITING_CREDIT = [
        TradeRecordStatus.LISTED,
        TradeRecordStatus.SOLD,
        TradeRecordStatus.REVERSIBLE,
    ];
    private static readonly BEFORE_REVERSAL_WINDOW = [TradeRecordStatus.LISTED, TradeRecordStatus.SOLD];
    private readonly alertedAssetIds = new Set<string>();

    constructor(
        private readonly records: TradeRecordRepository.FindByAssetId,
        private readonly history: TradeHistoryGateway.FindSale,
        private readonly logger: Logger,
    ) {}

    async of(credit: HistoricalCredit): Promise<Command[]> {
        const record = await this.records.findByAssetId(credit.assetId);
        if (!record) return this.alertUnknown(credit);
        const depositId = record.toPrimitives().depositId;
        if (depositId === null || !MissingSaleFacts.AWAITING_CREDIT.includes(record.getStatus())) return [];
        const sale = { depositId, credit, found: await this.history.findSale(depositId) };
        return [...this.saleOf(record, sale), ...this.reversalOf(record, sale), this.creditOf(sale)];
    }

    private alertUnknown({ assetId, marketHashName }: HistoricalCredit): Command[] {
        if (this.alertedAssetIds.has(assetId)) return [];
        this.alertedAssetIds.add(assetId);
        this.logger.error(TRADE_RECORD_LOG_EVENTS.UNKNOWN_CREDIT, {
            assetId,
            marketHashName,
            alert: TRADE_RECORD_ALERT,
        });
        return [];
    }

    private saleOf(record: TradeRecord, { depositId, credit, found }: Sale): Command[] {
        if (record.getStatus() !== TradeRecordStatus.LISTED) return [];
        const at = found?.soldAt ?? found?.reversibleAt ?? credit.creditedAt;
        return [new RecordSaleCommand({ depositId, saleCents: found?.saleCents ?? null, at })];
    }

    private reversalOf(record: TradeRecord, { depositId, found }: Sale): Command[] {
        if (!MissingSaleFacts.BEFORE_REVERSAL_WINDOW.includes(record.getStatus())) return [];
        if (!found || found.reversibleAt === null) return [];
        const at = found.reversibleAt;
        return [
            new RecordDeliveryCommand({ depositId, at }),
            new RecordReversalWindowCommand({ depositId, endsAt: found.reversalWindowEndsAt, at }),
        ];
    }

    private creditOf({ depositId, credit }: Sale): Command {
        return new RecordCreditCommand({ depositId, creditedCents: credit.creditedCents, at: credit.creditedAt });
    }
}
