import { ItemInspectedEvent } from "@/contexts/shared-kernel/events/item-inspected.event";
import { DeferredCommandListener } from "@/packages/application/deferred-command.listener";
import { RecordInspectionCommand } from "./record-inspection.command";

export class OnItemInspectedRecord extends DeferredCommandListener<ItemInspectedEvent> {
    subscribedTo(): string {
        return ItemInspectedEvent.EVENT_NAME;
    }

    protected toCommand({ payload }: ItemInspectedEvent, at: number): RecordInspectionCommand {
        const { purchaseId, patternNumber, wearFloat, paintIndex } = payload;
        return new RecordInspectionCommand({ purchaseId, inspection: { patternNumber, wearFloat, paintIndex }, at });
    }

    protected happenedAtOf(): number | null {
        return DeferredCommandListener.WHEN_PUBLISHED;
    }
}
