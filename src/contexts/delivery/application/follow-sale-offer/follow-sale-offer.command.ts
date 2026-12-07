import type { SaleOfferIdentity } from "@/contexts/shared-kernel/events/sale-offer-identity";
import { DeliveryStepCommand } from "../delivery-step.command";

export class FollowSaleOfferCommand extends DeliveryStepCommand {
    static readonly COMMAND_NAME = "follow_sale_offer";
    readonly tradeId: number;
    readonly accountId: number;
    readonly depositId: number;
    readonly tradeOfferId: string;

    constructor(offer: SaleOfferIdentity) {
        super();
        this.tradeId = offer.depositId;
        this.accountId = offer.accountId;
        this.depositId = offer.depositId;
        this.tradeOfferId = offer.tradeOfferId;
    }

    toIdentity(): SaleOfferIdentity {
        return { accountId: this.accountId, depositId: this.depositId, tradeOfferId: this.tradeOfferId };
    }
}
