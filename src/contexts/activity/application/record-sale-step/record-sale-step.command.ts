import type { SaleStep } from "../account-activity/skin-step";
import { ActivityCommand, type ActivityCommandProps } from "../activity.command";

export type RecordSaleStepProps = ActivityCommandProps & {
    itemId: string;
    step: SaleStep;
    itemName?: string | null;
    priceCents?: number | null;
    until?: number | null;
};

export class RecordSaleStepCommand extends ActivityCommand {
    static override readonly COMMAND_NAME = "activity_record_sale_step";
    readonly itemId: string;
    readonly step: SaleStep;
    readonly itemName: string | null;
    readonly priceCents: number | null;
    readonly until: number | null;

    constructor(props: RecordSaleStepProps) {
        super(props);
        this.itemId = props.itemId;
        this.step = props.step;
        this.itemName = props.itemName ?? null;
        this.priceCents = props.priceCents ?? null;
        this.until = props.until ?? null;
    }
}
