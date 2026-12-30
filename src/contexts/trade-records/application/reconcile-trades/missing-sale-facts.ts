import { TRADE_RECORD_ALERT, TRADE_RECORD_LOG_EVENTS } from "../trade-record.log-events";
import type { Command } from "@/packages/building-blocks/command";
import type { Logger } from "@/packages/application/logger";
import { EarliestCredit } from "../../domain/trade-record/earliest-credit";
import { TradeRecordStatus } from "../../domain/trade-record/trade-record-status";
import type { TradeRecord } from "../../domain/trade-record/trade-record";
import { RecordSaleCommand } from "../record-sale/record-sale.command";
import { RecordDeliveryCommand } from "../record-delivery/record-delivery.command";
import { RecordReversalWindowCommand } from "../record-reversal-window/record-reversal-window.command";
import { RecordCreditCommand } from "../record-credit/record-credit.command";
import type { TradeRecordRepository } from "../trade-record.repository";
import { RecordDepositEndingCommand } from "../record-deposit-ending/record-deposit-ending.command";
import type { HistoricalCredit, HistoricalSale, SaleEnding, TradeHistoryGateway } from "./trade-history.gateway";

export type HistoryReading = { readAt: number; previousReadAt: number | undefined };

export type SaleFindings = { commands: Command[]; awaitedCreditAt?: number };

type Sale = { depositId: number; credit: HistoricalCredit; found: HistoricalSale | undefined; reading: HistoryReading };

export class MissingSaleFacts {
    private static readonly AWAITING_CREDIT = [
        TradeRecordStatus.LISTED,
        TradeRecordStatus.SOLD,
        TradeRecordStatus.REVERSIBLE,
    ];
    private static readonly BEFORE_REVERSAL_WINDOW = [TradeRecordStatus.LISTED, TradeRecordStatus.SOLD];
    private static readonly UNKNOWN_REFERENCE = null;
    private readonly alertedAssetIds = new Set<string>();

    constructor(
        private readonly records: TradeRecordRepository.FindByAssetId,
        private readonly history: TradeHistoryGateway.FindSale,
        private readonly logger: Logger,
    ) {}

    async of(credit: HistoricalCredit, reading: HistoryReading): Promise<SaleFindings> {
        const record = await this.records.findByAssetId(credit.assetId);
        if (!record) return this.alertUnknown(credit);
        const depositId = record.toPrimitives().depositId;
        if (depositId === null || !MissingSaleFacts.AWAITING_CREDIT.includes(record.getStatus()))
            return { commands: [] };
        const sale = { depositId, credit, found: await this.history.findSale(depositId), reading };
        const untilWindow = [...this.saleOf(record, sale), ...this.reversalOf(record, sale)];
        const ending = sale.found?.ending;
        if (ending) return { commands: [...untilWindow, this.endingOf(sale, ending)] };
        if (this.isUnpaid(record, sale)) return { commands: untilWindow, awaitedCreditAt: credit.datedAt };
        return { commands: [...untilWindow, this.creditOf(record, sale)] };
    }

    private endingOf({ depositId, credit }: Sale, { as: ending, at }: SaleEnding): Command {
        return new RecordDepositEndingCommand({ depositId, invoiceId: credit.invoiceId, ending, at });
    }

    private isUnpaid(record: TradeRecord, { found, reading }: Sale): boolean {
        if (found) return !found.paid;
        const { reversalWindowEndsAt } = record.toPrimitives();
        return reversalWindowEndsAt !== null && !this.earliestCreditOf(record, found).allows(reading.readAt);
    }

    private alertUnknown({ invoiceId, assetId, marketHashName }: HistoricalCredit): SaleFindings {
        if (this.alertedAssetIds.has(assetId)) return { commands: [] };
        this.alertedAssetIds.add(assetId);
        this.logger.error(TRADE_RECORD_LOG_EVENTS.UNKNOWN_CREDIT, {
            invoiceId,
            assetId,
            marketHashName,
            alert: TRADE_RECORD_ALERT,
        });
        return { commands: [] };
    }

    private saleOf(record: TradeRecord, { depositId, credit, found }: Sale): Command[] {
        if (record.getStatus() !== TradeRecordStatus.LISTED) return [];
        const at = found?.soldAt ?? found?.reversibleAt ?? credit.datedAt;
        return [
            new RecordSaleCommand({
                depositId,
                invoiceId: credit.invoiceId,
                saleCents: found?.saleCents ?? null,
                saleReferenceCents: MissingSaleFacts.UNKNOWN_REFERENCE,
                at,
            }),
        ];
    }

    private reversalOf(record: TradeRecord, { depositId, credit, found }: Sale): Command[] {
        if (!MissingSaleFacts.BEFORE_REVERSAL_WINDOW.includes(record.getStatus())) return [];
        if (!found || found.reversibleAt === null) return [];
        const at = found.reversibleAt;
        const { invoiceId } = credit;
        return [
            new RecordDeliveryCommand({ depositId, invoiceId, at }),
            new RecordReversalWindowCommand({ depositId, invoiceId, endsAt: found.reversalWindowEndsAt, at }),
        ];
    }

    private creditOf(record: TradeRecord, sale: Sale): Command {
        const { depositId, credit } = sale;
        return new RecordCreditCommand({
            depositId,
            invoiceId: credit.invoiceId,
            creditedCents: credit.creditedCents,
            at: this.creditedAtOf(record, sale),
        });
    }

    private creditedAtOf(record: TradeRecord, sale: Sale): number {
        const { credit, found, reading } = sale;
        const earliest = this.earliestCreditOf(record, found);
        if (earliest.allows(credit.datedAt) && !this.wasPendingBefore(sale)) return credit.datedAt;
        const completedAt = found?.completedAt ?? null;
        return completedAt !== null && earliest.allows(completedAt) ? completedAt : reading.readAt;
    }

    private earliestCreditOf(record: TradeRecord, found: HistoricalSale | undefined): EarliestCredit {
        const known = record.toPrimitives();
        return EarliestCredit.of({
            soldAt: found?.soldAt ?? found?.reversibleAt ?? known.soldAt,
            reversalWindowEndsAt: found?.reversalWindowEndsAt ?? known.reversalWindowEndsAt,
        });
    }

    private wasPendingBefore({ credit, reading }: Sale): boolean {
        return reading.previousReadAt !== undefined && credit.datedAt < reading.previousReadAt;
    }
}
