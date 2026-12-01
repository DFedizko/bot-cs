import { Command } from "@/packages/building-blocks/command";
import type { CriteriaPrimitives } from "../../domain/wanted-item/criteria/criteria.factory";
import type { MaxForInCurrency } from "../max-for-in-currency";

type CommandProps = {
    accountId: number;
    itemName: string;
    maxFor?: MaxForInCurrency;
    criteria?: CriteriaPrimitives;
};

export class EditWantedItemCommand extends Command {
    static readonly COMMAND_NAME = "edit_wanted_item";
    public readonly accountId: number;
    public readonly itemName: string;
    public readonly maxFor?: MaxForInCurrency;
    public readonly criteria?: CriteriaPrimitives;

    constructor(props: CommandProps) {
        super();
        this.accountId = props.accountId;
        this.itemName = props.itemName;
        this.maxFor = props.maxFor;
        this.criteria = props.criteria;
    }
}
