import { Command } from "@/packages/building-blocks/command";
import type { ItemDetails } from "@/contexts/shared-kernel/domain/item-details";

export type ConfirmedPurchase = {
    depositId: number;
    priceCents: number;
    recommendedPriceCents: number | null;
    wearFloat: number | null;
    itemDetails: ItemDetails;
    reportedAt: number | null;
};

export type StartDeliveryProps = {
    tradeId: number;
    tradeOfferId: number;
    accountId: number;
    assetId: string;
    marketName: string;
    appId: number;
    sellerSteamId?: string;
    purchase?: ConfirmedPurchase;
};

export class StartDeliveryCommand extends Command {
    static readonly COMMAND_NAME = "start_delivery";
    readonly tradeId: number;
    readonly tradeOfferId: number;
    readonly accountId: number;
    readonly assetId: string;
    readonly marketName: string;
    readonly appId: number;
    readonly sellerSteamId?: string;
    readonly purchase?: ConfirmedPurchase;

    constructor(props: StartDeliveryProps) {
        super();
        this.tradeId = props.tradeId;
        this.tradeOfferId = props.tradeOfferId;
        this.accountId = props.accountId;
        this.assetId = props.assetId;
        this.marketName = props.marketName;
        this.appId = props.appId;
        this.sellerSteamId = props.sellerSteamId;
        this.purchase = props.purchase;
    }
}
