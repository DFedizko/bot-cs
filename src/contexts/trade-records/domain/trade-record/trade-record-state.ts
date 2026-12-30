import type { ItemDetails } from "@/contexts/shared-kernel/domain/item-details";
import type { ItemInspection } from "@/contexts/shared-kernel/domain/item-inspection";
import type { TradeRecordOrigin } from "./trade-record-origin";
import type { TradeRecordStatus } from "./trade-record-status";

export type TradeRecordState = ItemDetails &
    ItemInspection & {
        accountId: number;
        marketHashName: string;
        wearFloat: number | null;
        origin: TradeRecordOrigin;
        status: TradeRecordStatus;
        purchaseId: number | null;
        assetId: string | null;
        depositId: number | null;
        purchaseCents: number | null;
        purchaseReferenceCents: number | null;
        aboveReferenceBps: number | null;
        listedCents: number | null;
        listedReferenceCents: number | null;
        saleCents: number | null;
        saleReferenceCents: number | null;
        creditedCents: number | null;
        boughtAt: number | null;
        receivedAt: number | null;
        steamOfferId: string | null;
        tradeLockEndsAt: number | null;
        unlockedAt: number | null;
        listedAt: number | null;
        soldAt: number | null;
        deliveredAt: number | null;
        reversibleAt: number | null;
        reversalWindowEndsAt: number | null;
        creditedAt: number | null;
        endedAt: number | null;
        notes: string | null;
    };
