import type { ItemDetails } from "@/contexts/shared-kernel/domain/item-details";
import type { ItemInspection } from "@/contexts/shared-kernel/domain/item-inspection";
import type { TradeRecordOrigin } from "../domain/trade-record/trade-record-origin";
import type { TradeRecordStatus } from "../domain/trade-record/trade-record-status";

export type TradeRecordReading = ItemDetails &
    ItemInspection & {
        id: string;
        accountId: number;
        marketHashName: string;
        wearFloat: number | null;
        origin: TradeRecordOrigin;
        status: TradeRecordStatus;
        purchaseId: number | null;
        depositId: number | null;
        assetId: string | null;
        purchaseCents: number | null;
        purchaseReferenceCents: number | null;
        aboveReferenceBps: number | null;
        listedCents: number | null;
        listedReferenceCents: number | null;
        saleCents: number | null;
        saleReferenceCents: number | null;
        creditedCents: number | null;
        profitCents: number | null;
        returnBps: number | null;
        cycleTimeMs: number | null;
        dailyReturnPpm: number | null;
        boughtAt: string | null;
        receivedAt: string | null;
        tradeLockEndsAt: string | null;
        listedAt: string | null;
        soldAt: string | null;
        deliveredAt: string | null;
        reversalWindowEndsAt: string | null;
        creditedAt: string | null;
        notes: string | null;
    };

export type TradeRecordDto = Omit<TradeRecordReading, "dailyReturnPpm"> & {
    dailyReturnPpm?: number | null;
    annualizedReturnPpm?: number | null;
};
