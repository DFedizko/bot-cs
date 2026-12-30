import { Command } from "@/packages/building-blocks/command";

export type InspectItemProps = {
    accountId: number;
    purchaseId: number;
    steamOfferId: string;
};

export class InspectItemCommand extends Command {
    static readonly COMMAND_NAME = "inspect_item";
    readonly accountId: number;
    readonly purchaseId: number;
    readonly steamOfferId: string;

    constructor(props: InspectItemProps) {
        super();
        this.accountId = props.accountId;
        this.purchaseId = props.purchaseId;
        this.steamOfferId = props.steamOfferId;
    }
}
