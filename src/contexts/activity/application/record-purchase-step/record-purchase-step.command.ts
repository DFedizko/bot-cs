import type { PurchaseStep } from "../account-activity/skin-step";
import { ActivityCommand, type ActivityCommandProps } from "../activity.command";

export type RecordPurchaseStepProps = ActivityCommandProps & {
    itemId: string;
    alias?: string | undefined;
    step: PurchaseStep;
    itemName?: string | null;
    priceCents?: number | null;
    until?: number | null;
};

export class RecordPurchaseStepCommand extends ActivityCommand {
    static override readonly COMMAND_NAME = "activity_record_purchase_step";
    readonly itemId: string;
    readonly alias: string | undefined;
    readonly step: PurchaseStep;
    readonly itemName: string | null;
    readonly priceCents: number | null;
    readonly until: number | null;

    constructor(props: RecordPurchaseStepProps) {
        super(props);
        this.itemId = props.itemId;
        this.alias = props.alias;
        this.step = props.step;
        this.itemName = props.itemName ?? null;
        this.priceCents = props.priceCents ?? null;
        this.until = props.until ?? null;
    }
}
