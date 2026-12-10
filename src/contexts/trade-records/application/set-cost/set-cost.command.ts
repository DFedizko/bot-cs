import { Command } from "@/packages/building-blocks/command";

export type SetCostProps = { tradeRecordId: string; purchaseCents: number; at: number };

export class SetCostCommand extends Command {
    static readonly COMMAND_NAME = "set_trade_record_cost";
    readonly tradeRecordId: string;
    readonly purchaseCents: number;
    readonly at: number;

    constructor(props: SetCostProps) {
        super();
        this.tradeRecordId = props.tradeRecordId;
        this.purchaseCents = props.purchaseCents;
        this.at = props.at;
    }
}
