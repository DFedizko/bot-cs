import type { ItemSoldPayload } from "@/contexts/shared-kernel/events/item-sold.event";
import { DeliveryStepCommand } from "../delivery-step.command";

export type SendSaleOfferProps = Omit<ItemSoldPayload, "recommendedCents" | "reportedAt"> & {
    replacesOfferId?: string;
};

export class SendSaleOfferCommand extends DeliveryStepCommand {
    static readonly COMMAND_NAME = "send_sale_offer";
    readonly tradeId: number;
    readonly accountId: number;
    readonly depositId: number;
    readonly assetId: string;
    readonly appId: number;
    readonly marketHashName: string;
    readonly buyerSteamId: string;
    readonly tradeUrl: string;
    readonly deadline: string;
    readonly replacesOfferId?: string;

    constructor(props: SendSaleOfferProps) {
        super();
        this.tradeId = props.depositId;
        this.accountId = props.accountId;
        this.depositId = props.depositId;
        this.assetId = props.assetId;
        this.appId = props.appId;
        this.marketHashName = props.marketHashName;
        this.buyerSteamId = props.buyerSteamId;
        this.tradeUrl = props.tradeUrl;
        this.deadline = props.deadline;
        this.replacesOfferId = props.replacesOfferId;
    }

    toProps(): SendSaleOfferProps {
        return {
            accountId: this.accountId,
            depositId: this.depositId,
            assetId: this.assetId,
            appId: this.appId,
            marketHashName: this.marketHashName,
            buyerSteamId: this.buyerSteamId,
            tradeUrl: this.tradeUrl,
            deadline: this.deadline,
        };
    }
}
