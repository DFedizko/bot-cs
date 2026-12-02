import type { SaleItem } from "../../sale-offer/sale-item";
import { SaleOfferRejectionReason } from "../sale-offer-rejection-reason";
import { SaleOfferRule } from "../sale-offer-rule";
import type { SentOffer } from "../sent-offer";

const SINGLE_ITEM = 1;

export class GivesOnlySoldItem extends SaleOfferRule {
    readonly reason = SaleOfferRejectionReason.WRONG_ITEMS;

    constructor(private readonly soldItem: SaleItem) {
        super();
    }

    isSatisfiedBy(offer: SentOffer): boolean {
        const items = offer.getItemsToGive();
        return items.length === SINGLE_ITEM && this.isSoldItem(items[0]);
    }

    private isSoldItem(item: SaleItem): boolean {
        return (
            item.assetId === this.soldItem.assetId &&
            item.appId === this.soldItem.appId &&
            item.contextId === this.soldItem.contextId
        );
    }
}
