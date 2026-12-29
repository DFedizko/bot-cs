import type { AccountActivity } from "../account-activity/account-activity";
import type { ItemIdentity, RefusalReason } from "../account-activity/skin-card";
import { SkinStep } from "../account-activity/skin-step";
import { ActivityCommandHandler } from "../activity.command-handler";
import type { BidPlacedEntry, BidRefusedEntry } from "../watch-activity/activity-entry";
import { RecordBidAnswerCommand } from "./record-bid-answer.command";

export class RecordBidAnswerCommandHandler extends ActivityCommandHandler<RecordBidAnswerCommand> {
    subscribedTo(): string {
        return RecordBidAnswerCommand.COMMAND_NAME;
    }

    protected record(activity: AccountActivity, command: RecordBidAnswerCommand): BidPlacedEntry | BidRefusedEntry {
        const item = activity.identify({ itemId: command.itemId, itemName: null });
        if (command.outcome === "placed") return this.recordPlaced(activity, item, command);
        return this.recordRefused(activity, item, command);
    }

    private recordPlaced(activity: AccountActivity, item: ItemIdentity, bid: RecordBidAnswerCommand): BidPlacedEntry {
        const { accountId, at, priceCents, isCounterBid, respondedInMs, endsAt } = bid;
        activity.advance(item, new SkinStep("bid_placed", at))?.placeBid(bid);
        return { kind: "bid_placed", accountId, at, ...item, priceCents, isCounterBid, respondedInMs, endsAt };
    }

    private recordRefused(activity: AccountActivity, item: ItemIdentity, bid: RecordBidAnswerCommand): BidRefusedEntry {
        const { accountId, at, priceCents, availableCents } = bid;
        const refusal = { priceCents, reason: this.reasonOf(bid), availableCents };
        activity.advance(item, new SkinStep("bid_refused", at))?.refuseBid(refusal);
        return { kind: "bid_refused", accountId, at, ...item, ...refusal };
    }

    private reasonOf({ outcome, refusal }: RecordBidAnswerCommand): RefusalReason {
        if (outcome === "unanswered") return "no_answer";
        return refusal ?? "refused";
    }
}
