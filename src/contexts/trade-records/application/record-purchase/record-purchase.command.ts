import { Command } from "@/packages/building-blocks/command";
import type { ItemDetails } from "@/contexts/shared-kernel/domain/item-details";

export type RecordPurchaseProps = {
    accountId: number;
    purchaseId: number;
    depositId: number;
    marketHashName: string;
    purchaseCents: number;
    purchaseReferenceCents: number | null;
    wearFloat: number | null;
    at: number;
};

export type DescribedPurchaseProps = RecordPurchaseProps & { itemDetails: ItemDetails; invoiceId?: number };

export class RecordPurchaseCommand extends Command {
    static readonly COMMAND_NAME = "record_purchase";
    readonly accountId: number;
    readonly purchaseId: number;
    readonly depositId: number;
    readonly invoiceId?: number;
    readonly marketHashName: string;
    readonly purchaseCents: number;
    readonly purchaseReferenceCents: number | null;
    readonly wearFloat: number | null;
    readonly itemDetails: ItemDetails;
    readonly at: number;

    constructor(props: DescribedPurchaseProps) {
        super();
        this.accountId = props.accountId;
        this.purchaseId = props.purchaseId;
        this.depositId = props.depositId;
        this.invoiceId = props.invoiceId;
        this.marketHashName = props.marketHashName;
        this.purchaseCents = props.purchaseCents;
        this.purchaseReferenceCents = props.purchaseReferenceCents;
        this.wearFloat = props.wearFloat;
        this.itemDetails = props.itemDetails;
        this.at = props.at;
    }
}
