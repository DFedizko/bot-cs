import type { TradeRecordReading } from "../../application/trade-record.dto";
import type { TradeRecordRow } from "../daos/trade-record.row";

export class TradeRecordReadingMapper {
    static toReading(row: TradeRecordRow): TradeRecordReading {
        return {
            id: row.tradeRecordId,
            accountId: row.accountId,
            marketHashName: row.marketHashName,
            wearFloat: row.wearFloat,
            fadePercentage: row.fadePercentage,
            bluePercentage: row.bluePercentage,
            phase: row.phase,
            stickers: row.stickers,
            charms: row.charms,
            patternNumber: row.patternNumber,
            fullFloat: row.fullFloat,
            paintIndex: row.paintIndex,
            origin: row.origin,
            status: row.status,
            purchaseId: row.purchaseId,
            depositId: row.depositId,
            assetId: row.assetId,
            purchaseCents: row.purchaseCents,
            purchaseReferenceCents: row.purchaseReferenceCents,
            aboveReferenceBps: row.purchaseAboveReferenceBps,
            listedCents: row.listedCents,
            listedReferenceCents: row.listedReferenceCents,
            saleCents: row.saleCents,
            saleReferenceCents: row.saleReferenceCents,
            creditedCents: row.creditedCents,
            profitCents: row.profitCents,
            returnBps: row.returnBps,
            cycleTimeMs: row.cycleTimeMs,
            dailyReturnPpm: row.dailyReturnPpm,
            boughtAt: TradeRecordReadingMapper.toIso(row.boughtAt),
            receivedAt: TradeRecordReadingMapper.toIso(row.receivedAt),
            tradeLockEndsAt: TradeRecordReadingMapper.toIso(row.tradeLockEndsAt),
            listedAt: TradeRecordReadingMapper.toIso(row.listedAt),
            soldAt: TradeRecordReadingMapper.toIso(row.soldAt),
            deliveredAt: TradeRecordReadingMapper.toIso(row.deliveredAt),
            reversalWindowEndsAt: TradeRecordReadingMapper.toIso(row.reversalWindowEndsAt),
            creditedAt: TradeRecordReadingMapper.toIso(row.creditedAt),
            notes: row.notes,
        };
    }

    private static toIso(epochMs: number | null): string | null {
        return epochMs === null ? null : new Date(epochMs).toISOString();
    }
}
