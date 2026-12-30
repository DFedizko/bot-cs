import type { ItemInspection } from "@/contexts/shared-kernel/domain/item-inspection";
import { Command } from "@/packages/building-blocks/command";

export type RecordInspectionProps = {
    purchaseId: number;
    inspection: ItemInspection;
    at: number;
};

export class RecordInspectionCommand extends Command {
    static readonly COMMAND_NAME = "record_inspection";
    readonly purchaseId: number;
    readonly inspection: ItemInspection;
    readonly at: number;

    constructor(props: RecordInspectionProps) {
        super();
        this.purchaseId = props.purchaseId;
        this.inspection = props.inspection;
        this.at = props.at;
    }
}
