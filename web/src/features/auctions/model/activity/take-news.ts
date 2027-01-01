import type {
    ActivityEntry,
    AuctionEndedEntry,
    BidPlacedEntry,
    BidRefusedEntry,
    DecidedEntry,
    HighestBidEntry,
    TradeEntry,
} from "./activity-entry";
import { addBid } from "./add-bid";
import { extendEnd } from "./extend-end";
import { fillDetails } from "./fill-details";
import type { LadderBid, SkinInProgress } from "./skin-in-progress";

export type SkinEntry = Extract<ActivityEntry, { itemId: string }>;

const climb = (skin: SkinInProgress, bid: LadderBid, reportedTotal: number | null): SkinInProgress => {
    const ladder = addBid(skin.ladder, bid, reportedTotal);
    return { ...skin, ladder, highestBid: ladder.bids.at(-1) ?? null };
};

const takeApproval = (skin: SkinInProgress, entry: DecidedEntry): SkinInProgress => ({
    ...skin,
    openingPriceCents: entry.priceCents,
    recommendedPriceCents: entry.recommendedPriceCents,
    maxCents: entry.maxCents,
    rule: entry.rule,
    seller: entry.seller,
    details: fillDetails(entry.details, skin.details),
    endsAt: extendEnd(skin.endsAt, entry.endsAt),
});

const keepKnownLeader = (skin: SkinInProgress, ourBidCents: number): SkinInProgress => {
    const { step, highestBid } = skin;
    if (step !== "bid_placed" || !highestBid || highestBid.priceCents < ourBidCents) return skin;
    return { ...skin, step: highestBid.by === "us" ? "leading" : "outbid" };
};

const takeOurBid = (skin: SkinInProgress, { priceCents, at, respondedInMs, endsAt }: BidPlacedEntry) => ({
    ...climb(keepKnownLeader(skin, priceCents), { priceCents, by: "us", at }, null),
    respondedInMs: respondedInMs ?? skin.respondedInMs,
    refusal: null,
    endsAt: extendEnd(skin.endsAt, endsAt),
});

const takeRefusal = (skin: SkinInProgress, { reason, priceCents, availableCents }: BidRefusedEntry) => ({
    ...skin,
    refusal: { reason, priceCents, availableCents },
});

const takeHighestBid = (skin: SkinInProgress, entry: HighestBidEntry): SkinInProgress => {
    const by = entry.kind === "leading" ? "us" : "other";
    const climbed = climb(skin, { priceCents: entry.highestBidCents, by, at: entry.at }, entry.numberOfBids);
    return { ...climbed, maxCents: entry.maxCents, endsAt: extendEnd(skin.endsAt, entry.endsAt) };
};

const takeTerms = (skin: SkinInProgress, { priceCents, until }: TradeEntry): SkinInProgress => ({
    ...skin,
    priceCents: priceCents ?? skin.priceCents,
    until: until ?? skin.until,
});

const takeWin = (skin: SkinInProgress, { priceCents }: AuctionEndedEntry): SkinInProgress => ({ ...skin, priceCents });

const takeWhatHappened = (skin: SkinInProgress, entry: SkinEntry): SkinInProgress => {
    switch (entry.kind) {
        case "approved":
        case "rejected":
        case "skipped":
            return takeApproval(skin, entry);
        case "bid_placed":
            return takeOurBid(skin, entry);
        case "bid_refused":
            return takeRefusal(skin, entry);
        case "leading":
        case "outbid":
            return takeHighestBid(skin, entry);
        case "won":
        case "lost":
        case "left":
        case "not_joined":
            return takeWin(skin, entry);
        default:
            return takeTerms(skin, entry);
    }
};

export function takeNews(skin: SkinInProgress, entry: SkinEntry): SkinInProgress {
    const next = takeWhatHappened(skin, entry);
    return { ...next, details: fillDetails(next.details, entry.details) };
}
