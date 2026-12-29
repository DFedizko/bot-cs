import type {
    ActivityKind,
    AuctionEndedEntry,
    BidPlacedEntry,
    BidRefusedEntry,
    DecidedEntry,
    HighestBidEntry,
} from "../activity-entry";
import type { ActivityState, SkinInProgress } from "./activity-state";
import { countChecked } from "./apply-market";
import { addBid, type LadderBid } from "./bid-ladder";
import { finishSkin, noteOutcome, updateSkin } from "./skin-steps";

const ONE_ITEM = 1;
const NO_PROFIT = null;

const withBid = (skin: SkinInProgress, bid: LadderBid, reportedTotal: number | null): Partial<SkinInProgress> => ({
    ladder: addBid(skin.ladder, bid, reportedTotal),
    highestBid: skin.highestBid && skin.highestBid.priceCents >= bid.priceCents ? skin.highestBid : bid,
});

const stepAfterBid = ({ highestBid, step }: SkinInProgress, priceCents: number): ActivityKind => {
    if (step !== "bid_placed" || !highestBid || highestBid.priceCents < priceCents) return step;
    return highestBid.by === "us" ? "leading" : "outbid";
};

const latestEnd = ({ endsAt }: SkinInProgress, reported: number | null): number | null =>
    reported === null ? endsAt : Math.max(reported, endsAt ?? 0);

export const applyDecided = (state: ActivityState, entry: DecidedEntry): ActivityState => {
    const checked = countChecked(state, entry.at, ONE_ITEM);
    if (entry.kind !== "approved") return checked;
    const { priceCents, recommendedPriceCents, maxCents, rule, endsAt, details, seller } = entry;
    const facts = { openingPriceCents: priceCents, recommendedPriceCents, maxCents, rule, details, seller };
    const matched = { ...checked, lastMatchAt: Math.max(entry.at, checked.lastMatchAt ?? 0) };
    return updateSkin(matched, entry, (skin) => ({ ...facts, endsAt: latestEnd(skin, endsAt) }));
};

export const applyBidPlaced = (state: ActivityState, entry: BidPlacedEntry): ActivityState =>
    updateSkin(state, entry, (skin) => ({
        ...withBid(skin, { priceCents: entry.priceCents, by: "us", at: entry.at }, null),
        step: stepAfterBid(skin, entry.priceCents),
        endsAt: latestEnd(skin, entry.endsAt),
        respondedInMs: entry.respondedInMs ?? skin.respondedInMs,
        refusal: null,
    }));

export const applyBidRefused = (
    state: ActivityState,
    { reason, priceCents, availableCents, ...entry }: BidRefusedEntry,
): ActivityState =>
    updateSkin(state, { ...entry, reason, priceCents, availableCents }, () => ({
        refusal: { reason, priceCents, availableCents },
    }));

export const applyHighestBid = (state: ActivityState, entry: HighestBidEntry): ActivityState => {
    const by = entry.kind === "leading" ? "us" : "other";
    return updateSkin(state, entry, (skin) => ({
        ...withBid(skin, { priceCents: entry.highestBidCents, by, at: entry.at }, entry.numberOfBids),
        endsAt: latestEnd(skin, entry.endsAt),
        maxCents: entry.maxCents,
    }));
};

export const applyAuctionEnd = (state: ActivityState, entry: AuctionEndedEntry): ActivityState => {
    const { kind, priceCents } = entry;
    if (kind === "won")
        return noteOutcome(
            updateSkin(state, entry, () => ({ priceCents })),
            entry,
            "won",
        );
    const finished = finishSkin(state, entry, { priceCents, profitCents: NO_PROFIT });
    return kind === "not_joined" || finished === state ? finished : noteOutcome(finished, entry, kind);
};
