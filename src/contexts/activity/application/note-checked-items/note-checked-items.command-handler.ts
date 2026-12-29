import type { AccountActivity } from "../account-activity/account-activity";
import { ActivityCommandHandler } from "../activity.command-handler";
import type { SeenEntry } from "../watch-activity/activity-entry";
import { NoteCheckedItemsCommand } from "./note-checked-items.command";

export class NoteCheckedItemsCommandHandler extends ActivityCommandHandler<NoteCheckedItemsCommand> {
    subscribedTo(): string {
        return NoteCheckedItemsCommand.COMMAND_NAME;
    }

    protected record(activity: AccountActivity, command: NoteCheckedItemsCommand): SeenEntry {
        const { accountId, at, count, latestName } = command;
        activity.checkedItems.add(count, at);
        activity.dropAbandonedCards(at);
        return { kind: "seen", accountId, at, count, latestName };
    }
}
