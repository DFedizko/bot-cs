import { ValueObject } from "@/packages/building-blocks/value-object";
import { CS_APP_ID } from "@/contexts/shared-kernel/domain/cs-app-id";
import type { SaleItem } from "../sale-offer/sale-item";
import type { Sale } from "../sale-offer/sale";
import { SentOfferStatus } from "./sent-offer-status";

export type SentOfferProps = {
    id: string;
    partnerSteamId: string;
    status: SentOfferStatus;
    itemsToGive: readonly SaleItem[];
    itemsToReceive: readonly SaleItem[];
    createdAt: number | null;
    updatedAt: number | null;
};

const OPEN_STATUSES: readonly SentOfferStatus[] = [SentOfferStatus.NEEDS_CONFIRMATION, SentOfferStatus.ACTIVE];
const UNDELIVERED_STATUSES: readonly SentOfferStatus[] = [
    SentOfferStatus.CANCELLED,
    SentOfferStatus.CLOSED,
    SentOfferStatus.DECLINED,
];

export class SentOffer extends ValueObject<SentOfferProps> {
    static create(props: SentOfferProps): SentOffer {
        return new SentOffer({
            ...props,
            itemsToGive: props.itemsToGive.map((item) => ({ ...item })),
            itemsToReceive: props.itemsToReceive.map((item) => ({ ...item })),
        });
    }

    getId(): string {
        return this.value.id;
    }

    getPartnerSteamId(): string {
        return this.value.partnerSteamId;
    }

    getStatus(): SentOfferStatus {
        return this.value.status;
    }

    getItemsToGive(): readonly SaleItem[] {
        return this.value.itemsToGive;
    }

    getItemsToReceive(): readonly SaleItem[] {
        return this.value.itemsToReceive;
    }

    getUpdatedAt(): number | null {
        return this.value.updatedAt;
    }

    isOpen(): boolean {
        return OPEN_STATUSES.includes(this.value.status);
    }

    isFromEarlierSale(listedAt: number | undefined, nowMs: number): boolean {
        return UNDELIVERED_STATUSES.includes(this.value.status) && this.wasCreatedBefore(listedAt, nowMs);
    }

    wasCreatedBefore(listedAt: number | undefined, nowMs: number): boolean {
        const { createdAt } = this.value;
        if (!createdAt || !listedAt) return false;
        return createdAt < listedAt && listedAt <= nowMs;
    }

    needsConfirmation(): boolean {
        return this.value.status === SentOfferStatus.NEEDS_CONFIRMATION;
    }

    givesItemOf(sale: Sale): boolean {
        return this.givesAsset(sale.getItem().assetId);
    }

    givesAsset(assetId: string): boolean {
        return this.value.itemsToGive.some((item) => item.assetId === assetId && item.appId === CS_APP_ID);
    }
}
