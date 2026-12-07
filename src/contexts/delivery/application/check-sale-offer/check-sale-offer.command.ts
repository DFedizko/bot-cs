import type { SaleOfferIdentity } from "@/contexts/shared-kernel/events/sale-offer-identity";
import type { SaleTradePhase } from "../../domain/sale-offer-follow-up/sale-trade-phase";
import { DeliveryStepCommand } from "../delivery-step.command";

export class CheckSaleOfferCommand extends DeliveryStepCommand {
    static readonly COMMAND_NAME = "check_sale_offer";
    readonly tradeId: number;
    readonly accountId: number;
    readonly depositId: number;
    readonly tradeOfferId: string;

    constructor(
        offer: SaleOfferIdentity,
        readonly reportedEnd?: SaleTradePhase,
    ) {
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
