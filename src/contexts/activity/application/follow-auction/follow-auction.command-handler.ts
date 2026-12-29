import type { AccountActivity } from "../account-activity/account-activity";
import { SkinStep } from "../account-activity/skin-step";
import { ActivityCommandHandler } from "../activity.command-handler";
import type { HighestBidEntry } from "../watch-activity/activity-entry";
import { FollowAuctionCommand } from "./follow-auction.command";

export class FollowAuctionCommandHandler extends ActivityCommandHandler<FollowAuctionCommand> {
    subscribedTo(): string {
        return FollowAuctionCommand.COMMAND_NAME;
    }

    protected record(activity: AccountActivity, command: FollowAuctionCommand): HighestBidEntry {
        const { accountId, at, leader, highestBidCents, numberOfBids, maxCents, endsAt } = command;
        const kind = leader === "us" ? "leading" : "outbid";
        const item = activity.identify(command);
        const bid = { priceCents: highestBidCents, by: leader, at };
        activity.advance(item, new SkinStep(kind, at))?.followAuction({ bid, numberOfBids, maxCents, endsAt });
        return { kind, accountId, at, ...item, highestBidCents, numberOfBids, maxCents, endsAt };
    }
}
