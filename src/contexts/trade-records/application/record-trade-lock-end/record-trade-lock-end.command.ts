import { Command } from "@/packages/building-blocks/command";

export type RecordTradeLockEndProps = {
    purchaseId: number;
    tradeLockEndsAt: number;
    at: number;
};

export class RecordTradeLockEndCommand extends Command {
    static readonly COMMAND_NAME = "record_trade_lock_end";
    readonly purchaseId: number;
    readonly tradeLockEndsAt: number;
    readonly at: number;

    constructor(props: RecordTradeLockEndProps) {
        super();
        this.purchaseId = props.purchaseId;
        this.tradeLockEndsAt = props.tradeLockEndsAt;
        this.at = props.at;
    }
}
