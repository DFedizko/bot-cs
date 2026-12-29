import { Command } from "@/packages/building-blocks/command";

export type RecordSaleProps = {
    depositId: number;
    saleCents: number | null;
    saleReferenceCents: number | null;
    at: number;
};

export class RecordSaleCommand extends Command {
    static readonly COMMAND_NAME = "record_sale";
    readonly depositId: number;
    readonly saleCents: number | null;
    readonly saleReferenceCents: number | null;
    readonly at: number;

    constructor(props: RecordSaleProps) {
        super();
        this.depositId = props.depositId;
        this.saleCents = props.saleCents;
        this.saleReferenceCents = props.saleReferenceCents;
        this.at = props.at;
    }
}
