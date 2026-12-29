import { CoinCents } from "./coin-cents";
import { TradeRecordOrigin } from "./trade-record-origin";
import type { TradeRecordOpenedPayload } from "./events/trade-record-opened.event";

export type ItemProps = { accountId: number; marketHashName: string; wearFloat: number | null };

export type PurchaseProps = ItemProps & {
    purchaseId: number;
    purchaseCents: number;
    purchaseReferenceCents: number | null;
};

type Opening = Omit<TradeRecordOpenedPayload, "factKey">;

export class TradeRecordOpening {
    static ofPurchase(purchase: PurchaseProps, origin: TradeRecordOrigin): Opening {
        CoinCents.require("purchase cost", purchase.purchaseCents);
        if (purchase.purchaseReferenceCents !== null)
            CoinCents.require("reference price", purchase.purchaseReferenceCents);
        return { ...purchase, origin };
    }

    static ofUnseenPurchase(item: ItemProps): Opening {
        return {
            ...item,
            origin: TradeRecordOrigin.UNKNOWN,
            purchaseId: null,
            purchaseCents: null,
            purchaseReferenceCents: null,
        };
    }
}
