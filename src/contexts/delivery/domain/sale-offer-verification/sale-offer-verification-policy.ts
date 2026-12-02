import type { Sale } from "../sale-offer/sale";
import type { SaleOfferRule } from "./sale-offer-rule";
import { SaleOfferVerdict } from "./sale-offer-verdict";
import type { SentOffer } from "./sent-offer";
import { IsExpectedOffer } from "./rules/is-expected-offer";
import { GoesToBuyer } from "./rules/goes-to-buyer";
import { GivesOnlySoldItem } from "./rules/gives-only-sold-item";
import { AsksForNothing } from "./rules/asks-for-nothing";
import { IsOpen } from "./rules/is-open";

export class SaleOfferVerificationPolicy {
    private constructor(private readonly rules: readonly SaleOfferRule[]) {}

    static forSale(sale: Sale): SaleOfferVerificationPolicy {
        return new SaleOfferVerificationPolicy(SaleOfferVerificationPolicy.saleRules(sale));
    }

    static forOffer(sale: Sale, offerId: string): SaleOfferVerificationPolicy {
        return new SaleOfferVerificationPolicy([
            new IsExpectedOffer(offerId),
            ...SaleOfferVerificationPolicy.saleRules(sale),
        ]);
    }

    verify(offer: SentOffer): SaleOfferVerdict {
        const broken = this.rules.filter((rule) => !rule.isSatisfiedBy(offer));
        return new SaleOfferVerdict(
            offer.getId(),
            broken.map((rule) => rule.reason),
        );
    }

    private static saleRules(sale: Sale): SaleOfferRule[] {
        return [
            new GoesToBuyer(sale.getBuyerSteamId()),
            new GivesOnlySoldItem(sale.getItem()),
            new AsksForNothing(),
            new IsOpen(),
        ];
    }
}
