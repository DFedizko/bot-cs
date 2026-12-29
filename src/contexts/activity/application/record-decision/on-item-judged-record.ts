import { ItemJudgedEvent } from "@/contexts/shared-kernel/events/item-judged.event";
import { ActivityListener } from "../activity.listener";
import { RecordDecisionCommand } from "./record-decision.command";

export class OnItemJudgedRecord extends ActivityListener<ItemJudgedEvent> {
    subscribedTo(): string {
        return ItemJudgedEvent.EVENT_NAME;
    }

    protected toCommand({ eventId: factKey, payload }: ItemJudgedEvent): RecordDecisionCommand {
        return new RecordDecisionCommand({ ...payload, factKey, itemId: String(payload.itemId) });
    }
}
