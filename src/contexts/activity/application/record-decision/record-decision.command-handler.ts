import type { AccountActivity } from "../account-activity/account-activity";
import type { ItemIdentity } from "../account-activity/skin-card";
import { SkinStep } from "../account-activity/skin-step";
import { ActivityCommandHandler } from "../activity.command-handler";
import type { DecidedEntry } from "../watch-activity/activity-entry";
import { RecordDecisionCommand } from "./record-decision.command";

export class RecordDecisionCommandHandler extends ActivityCommandHandler<RecordDecisionCommand> {
    private static readonly ONE_ITEM = 1;
    private static readonly WITHIN_MAX = 0;

    subscribedTo(): string {
        return RecordDecisionCommand.COMMAND_NAME;
    }

    protected record(activity: AccountActivity, command: RecordDecisionCommand): DecidedEntry {
        const { accountId, at, verdict, priceCents, recommendedPriceCents, maxCents } = command;
        const { rule, isAuction, endsAt, details, seller } = command;
        const item = activity.identify(command);
        activity.checkedItems.add(RecordDecisionCommandHandler.ONE_ITEM, at);
        if (verdict === "approved") this.openCard(activity, item, command);
        const overMaxCents = Math.max(RecordDecisionCommandHandler.WITHIN_MAX, priceCents - maxCents);
        const price = { priceCents, recommendedPriceCents, maxCents, overMaxCents, rule };
        return { kind: verdict, accountId, at, ...item, isAuction, endsAt, details, seller, ...price };
    }

    private openCard(activity: AccountActivity, item: ItemIdentity, command: RecordDecisionCommand): void {
        const { at, priceCents: openingPriceCents, recommendedPriceCents, maxCents, rule, details, seller } = command;
        activity.noteMatch(at);
        const approval = { openingPriceCents, recommendedPriceCents, maxCents, rule, details, seller };
        activity.advance(item, new SkinStep("approved", at))?.approve(approval, command.endsAt);
    }
}
