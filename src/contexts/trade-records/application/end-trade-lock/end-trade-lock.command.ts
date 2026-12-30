import { Command } from "@/packages/building-blocks/command";

export type EndTradeLockProps = {
    purchaseId: number;
    at: number;
};

export class EndTradeLockCommand extends Command {
    static readonly COMMAND_NAME = "end_trade_lock";
    readonly purchaseId: number;
    readonly at: number;

    constructor(props: EndTradeLockProps) {
        super();
        this.purchaseId = props.purchaseId;
        this.at = props.at;
    }
}
