import { Command } from "@/packages/building-blocks/command";

export type RecordManualPurchaseProps = {
    accountId: number;
    purchaseId: number;
    marketHashName: string;
    purchaseCents: number;
    recommendedCents: number | null;
    wearFloat: number | null;
    at: number;
};

export class RecordManualPurchaseCommand extends Command {
    static readonly COMMAND_NAME = "record_manual_purchase";
    readonly accountId: number;
    readonly purchaseId: number;
    readonly marketHashName: string;
    readonly purchaseCents: number;
    readonly recommendedCents: number | null;
    readonly wearFloat: number | null;
    readonly at: number;

    constructor(props: RecordManualPurchaseProps) {
        super();
        this.accountId = props.accountId;
        this.purchaseId = props.purchaseId;
        this.marketHashName = props.marketHashName;
        this.purchaseCents = props.purchaseCents;
        this.recommendedCents = props.recommendedCents;
        this.wearFloat = props.wearFloat;
        this.at = props.at;
    }
}
