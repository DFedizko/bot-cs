import { ItemsSeenEvent } from "@/contexts/shared-kernel/events/items-seen.event";
import { ActivityListener } from "../activity.listener";
import { NoteCheckedItemsCommand } from "./note-checked-items.command";

export class OnItemsSeenNote extends ActivityListener<ItemsSeenEvent> {
    subscribedTo(): string {
        return ItemsSeenEvent.EVENT_NAME;
    }

    protected toCommand({ eventId: factKey, payload }: ItemsSeenEvent): NoteCheckedItemsCommand {
        return new NoteCheckedItemsCommand({ ...payload, factKey });
    }
}
