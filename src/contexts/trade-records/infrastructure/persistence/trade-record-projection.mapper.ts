import type { TradeRecordPrimitives } from "../../domain/trade-record/trade-record";
import { TradeMetrics } from "../../domain/trade-metrics/trade-metrics";
import type { TradeRecordRow } from "../daos/trade-record.row";

export class TradeRecordProjectionMapper {
    static toRow(record: TradeRecordPrimitives, updatedAt: number): TradeRecordRow {
        const metrics = TradeMetrics.of(record);
        return {
            tradeRecordId: record.id,
            accountId: record.accountId,
            marketHashName: record.marketHashName,
            wearFloat: record.wearFloat,
            fadePercentage: record.fadePercentage,
            bluePercentage: record.bluePercentage,
            phase: record.phase,
            stickers: record.stickers,
            charms: record.charms,
            patternNumber: record.patternNumber,
            fullFloat: record.fullFloat,
            paintIndex: record.paintIndex,
            origin: record.origin,
            status: record.status,
            purchaseId: record.purchaseId,
            assetId: record.assetId,
            depositId: record.depositId,
            purchaseCents: record.purchaseCents,
            purchaseReferenceCents: record.purchaseReferenceCents,
            purchaseAboveReferenceBps: record.aboveReferenceBps,
            listedCents: record.listedCents,
            listedReferenceCents: record.listedReferenceCents,
            saleCents: record.saleCents,
            saleReferenceCents: record.saleReferenceCents,
            creditedCents: record.creditedCents,
            boughtAt: record.boughtAt,
            receivedAt: record.receivedAt,
            tradeLockEndsAt: record.tradeLockEndsAt,
            listedAt: record.listedAt,
            soldAt: record.soldAt,
            deliveredAt: record.deliveredAt,
            reversalWindowEndsAt: record.reversalWindowEndsAt,
            creditedAt: record.creditedAt,
            profitCents: metrics.profitCents,
            returnBps: metrics.returnBps,
            cycleTimeMs: metrics.cycleTimeMs,
            dailyReturnPpm: metrics.dailyReturnPpm,
            notes: record.notes,
            streamVersion: record.version,
            updatedAt,
        };
    }
}
