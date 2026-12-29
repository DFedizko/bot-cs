import type { ItemDetails, SellerRecord } from "@/contexts/shared-kernel/events/item-details";
import { Command } from "@/packages/building-blocks/command";

type CommandProps = {
    itemId: number;
    accountId: number;
    itemName: string;
    price: number;
    aboveRecommendedPercentage: string;
    referencePrice: number;
    inAuction: boolean;
    endsAt?: number;
    details?: ItemDetails;
    seller?: SellerRecord;
};

export class EvaluateItemCommand extends Command {
    public static readonly COMMAND_NAME = "evaluate_item";
    public readonly itemId: number;
    public readonly accountId: number;
    public readonly itemName: string;
    public readonly price: number;
    public readonly aboveRecommendedPercentage: string;
    public readonly referencePrice: number;
    public readonly inAuction: boolean;
    public readonly endsAt?: number;
    public readonly details?: ItemDetails;
    public readonly seller?: SellerRecord;

    constructor(props: CommandProps) {
        super();
        this.itemId = props.itemId;
        this.accountId = props.accountId;
        this.itemName = props.itemName;
        this.price = props.price;
        this.aboveRecommendedPercentage = props.aboveRecommendedPercentage;
        this.referencePrice = props.referencePrice;
        this.inAuction = props.inAuction;
        this.endsAt = props.endsAt;
        this.details = props.details;
        this.seller = props.seller;
    }
}
