import { ItemValue } from "./item-value";
import { ValueObject } from "@/packages/building-blocks/value-object";
import { AboveRecommendedPercentage } from "./above-recommended-percentage";
import { ReferencePrice } from "./reference-price";
import { CoinCent } from "@/contexts/trading/shared/domain/coin-cent";

export type CandidatePrimitives = {
    value: number;
    referencePrice: number;
    aboveRecommendedPercentage: string;
};

export class BidCandidate extends ValueObject<{
    value: ItemValue;
    referencePrice: ReferencePrice;
    aboveRecommendedPercentage: AboveRecommendedPercentage;
}> {
    constructor(props: CandidatePrimitives) {
        super({
            value: CoinCent(props.value),
            referencePrice: CoinCent(props.referencePrice),
            aboveRecommendedPercentage: AboveRecommendedPercentage.fromPercent(props.aboveRecommendedPercentage),
        });
    }

    getBidValue(): ItemValue {
        return this.value.value;
    }

    getReferencePrice(): ReferencePrice {
        return this.value.referencePrice;
    }

    getAboveRecommendedPercentage(): AboveRecommendedPercentage {
        return this.value.aboveRecommendedPercentage;
    }
}
