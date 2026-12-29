import type { AuctionChangedEvent } from "@/contexts/shared-kernel/events/auction-changed.event";
import type { AuctionEndedEvent } from "@/contexts/shared-kernel/events/auction-ended.event";
import type { BidAnsweredEvent } from "@/contexts/shared-kernel/events/bid-answered.event";
import type { ItemJudgedEvent } from "@/contexts/shared-kernel/events/item-judged.event";
import type { ItemsSeenEvent } from "@/contexts/shared-kernel/events/items-seen.event";
import type { MarketConnectionChangedEvent } from "@/contexts/shared-kernel/events/market-connection-changed.event";
import type { ActivityFact } from "../activity-entry";

export const translateItemsSeen = ({ eventId, payload }: ItemsSeenEvent): ActivityFact => {
    const { accountId, at, count, latestName } = payload;
    return { key: eventId, entry: { kind: "seen", accountId, at, count, latestName } };
};

export const translateConnection = ({ eventId, payload }: MarketConnectionChangedEvent): ActivityFact => {
    const { accountId, at, attempt, isConnected } = payload;
    return { key: eventId, entry: { kind: isConnected ? "online" : "offline", accountId, at, attempt } };
};

export const translateItemJudged = ({ eventId, payload }: ItemJudgedEvent): ActivityFact => {
    const { accountId, at, itemId, itemName, verdict, priceCents, recommendedPriceCents, maxCents } = payload;
    const { rule, isAuction, endsAt, details, seller } = payload;
    const overMaxCents = Math.max(0, priceCents - maxCents);
    const price = { priceCents, recommendedPriceCents, maxCents, overMaxCents, rule };
    const item = { accountId, at, itemId: String(itemId), itemName, isAuction, endsAt, details, seller };
    return { key: eventId, entry: { kind: verdict, ...item, ...price } };
};

export const translateBidAnswered = ({ eventId, payload }: BidAnsweredEvent): ActivityFact => {
    const { accountId, at, itemId, outcome, priceCents, isCounterBid, respondedInMs, endsAt } = payload;
    const bid = { accountId, at, itemId: String(itemId), itemName: null, priceCents };
    if (outcome === "placed")
        return { key: eventId, entry: { kind: "bid_placed", ...bid, isCounterBid, respondedInMs, endsAt } };
    const reason = outcome === "unanswered" ? "no_answer" : (payload.refusal ?? "refused");
    return {
        key: eventId,
        entry: { kind: "bid_refused", ...bid, reason, availableCents: payload.availableCents },
    };
};

export const translateAuctionChanged = ({ eventId, payload }: AuctionChangedEvent): ActivityFact => {
    const { accountId, at, itemId, itemName, leader, highestBidCents, numberOfBids, maxCents, endsAt } = payload;
    const auction = {
        accountId,
        at,
        itemId: String(itemId),
        itemName,
        highestBidCents,
        numberOfBids,
        maxCents,
        endsAt,
    };
    return { key: eventId, entry: { kind: leader === "us" ? "leading" : "outbid", ...auction } };
};

export const translateAuctionEnded = ({ eventId, payload }: AuctionEndedEvent): ActivityFact => {
    const { accountId, at, itemId, outcome, highestBidCents, maxCents } = payload;
    const auction = { accountId, at, itemId: String(itemId), itemName: null, priceCents: highestBidCents, maxCents };
    return { key: eventId, entry: { kind: outcome, ...auction } };
};
