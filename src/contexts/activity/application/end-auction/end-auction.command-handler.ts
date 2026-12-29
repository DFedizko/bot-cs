import type { AccountActivity } from "../account-activity/account-activity";
import type { ItemIdentity } from "../account-activity/skin-card";
import { SkinStep } from "../account-activity/skin-step";
import { ActivityCommandHandler } from "../activity.command-handler";
import type { AuctionEndedEntry } from "../watch-activity/activity-entry";
import { EndAuctionCommand } from "./end-auction.command";

export class EndAuctionCommandHandler extends ActivityCommandHandler<EndAuctionCommand> {
    subscribedTo(): string {
        return EndAuctionCommand.COMMAND_NAME;
    }

    protected record(activity: AccountActivity, command: EndAuctionCommand): AuctionEndedEntry {
        const { accountId, at, outcome, priceCents, maxCents } = command;
        const item = activity.identify({ itemId: command.itemId, itemName: null });
        if (outcome === "won") this.keepWonItem(activity, item, command);
        else this.finishItem(activity, item, command);
        return { kind: outcome, accountId, at, ...item, priceCents, maxCents };
    }

    private keepWonItem(activity: AccountActivity, item: ItemIdentity, { at, priceCents }: EndAuctionCommand): void {
        activity.advance(item, new SkinStep("won", at))?.win(priceCents);
        activity.outcomes.note({ itemId: item.itemId, result: "won", at });
    }

    private finishItem(activity: AccountActivity, item: ItemIdentity, command: EndAuctionCommand): void {
        const { at, outcome, priceCents } = command;
        const isFinished = activity.finish(item, new SkinStep(outcome, at), { priceCents, profitCents: null });
        if (!isFinished || outcome === "won" || outcome === "not_joined") return;
        activity.outcomes.note({ itemId: item.itemId, result: outcome, at });
    }
}
