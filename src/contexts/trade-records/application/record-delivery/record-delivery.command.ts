import { Command } from "@/packages/building-blocks/command";

export type RecordDeliveryProps = {
    depositId: number;
    at: number;
};

export class RecordDeliveryCommand extends Command {
    static readonly COMMAND_NAME = "record_delivery";
    readonly depositId: number;
    readonly at: number;

    constructor(props: RecordDeliveryProps) {
        super();
        this.depositId = props.depositId;
        this.at = props.at;
    }
}
