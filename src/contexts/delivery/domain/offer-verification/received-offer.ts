import { ValueObject } from "@/packages/building-blocks/value-object";
import type { ExpectedItem } from "../delivery/expected-item";

export type OfferItem = { assetId: string; appId: number; marketHashName: string; isCommodity: boolean };

export type ReceivedOfferProps = {
    id: string;
    partnerSteamId: string;
    isActive: boolean;
    isGlitched: boolean;
    isOnHold: boolean;
    itemsToGive: readonly OfferItem[];
    itemsToReceive: readonly OfferItem[];
};

export class ReceivedOffer extends ValueObject<ReceivedOfferProps> {
    static create(props: ReceivedOfferProps): ReceivedOffer {
        return new ReceivedOffer({
            ...props,
            itemsToGive: [...props.itemsToGive],
            itemsToReceive: [...props.itemsToReceive],
        });
    }

    getId(): string {
        return this.value.id;
    }

    getPartnerSteamId(): string {
        return this.value.partnerSteamId;
    }

    isActive(): boolean {
        return this.value.isActive;
    }

    isGlitched(): boolean {
        return this.value.isGlitched;
    }

    isOnHold(): boolean {
        return this.value.isOnHold;
    }

    getItemsToGive(): readonly OfferItem[] {
        return this.value.itemsToGive;
    }

    getItemsToReceive(): readonly OfferItem[] {
        return this.value.itemsToReceive;
    }

    compareAge(other: ReceivedOffer): number {
        return Number(BigInt(this.getId()) - BigInt(other.getId()));
    }

    carriesAssetOf(expected: ExpectedItem): boolean {
        return this.value.itemsToReceive.some((item) => expected.isSameAsset(item.assetId, item.appId));
    }
}
