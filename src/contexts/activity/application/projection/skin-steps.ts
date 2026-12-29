import type { ActivityKind, SkinEntry } from "../activity-entry";
import {
    blankSkin,
    type ActivityState,
    type FinishedSkin,
    type OutcomeResult,
    type SkinInProgress,
    type SkinStage,
} from "./activity-state";

const MAX_SKINS = 100;
const MAX_FINISHED = 30;
const MAX_OUTCOMES = 1_000;
const STAGES: readonly SkinStage[] = ["bidding", "receiving", "selling"];
const STAGE_KINDS: Readonly<Record<SkinStage, readonly ActivityKind[]>> = {
    bidding: ["approved", "bid_placed", "bid_refused", "leading", "outbid", "lost", "left", "not_joined"],
    receiving: [
        "won",
        "bought",
        "awaiting_offer",
        "offer_accepted",
        "delivery_failed",
        "purchase_disputed",
        "purchase_cancelled",
        "received",
    ],
    selling: [
        "listed",
        "buyer_found",
        "sale_offer_cancelled",
        "sale_offer_sent",
        "sale_accepted",
        "held",
        "listing_cancelled",
        "sale_disputed",
        "sale_reversed",
        "credited",
    ],
};
const STARTS_AGAIN: readonly ActivityKind[] = ["listed", "buyer_found", "sale_offer_cancelled"];
const ENDINGS: readonly ActivityKind[] = [
    "lost",
    "left",
    "not_joined",
    "received",
    "delivery_failed",
    "purchase_disputed",
    "purchase_cancelled",
    "listing_cancelled",
    "sale_disputed",
    "sale_reversed",
    "credited",
];

export const isEnding = (kind: ActivityKind): boolean => ENDINGS.includes(kind);

const stageOf = (kind: ActivityKind): SkinStage =>
    STAGES.find((stage) => STAGE_KINDS[stage].includes(kind)) ?? "bidding";
const rankOf = (kind: ActivityKind): number => STAGES.indexOf(stageOf(kind));
const orderOf = (kind: ActivityKind): number => STAGE_KINDS[stageOf(kind)].indexOf(kind);

export const findSkin = ({ skins }: ActivityState, itemId: string): SkinInProgress | undefined =>
    skins.find((skin) => skin.itemId === itemId);

const isLate = (state: ActivityState, { itemId, kind, at }: SkinEntry): boolean => {
    const skin = findSkin(state, itemId);
    if (skin) return rankOf(kind) < STAGES.indexOf(skin.stage);
    const finished = state.finished.find((known) => known.itemId === itemId);
    if (!finished) return false;
    const [rank, finishedRank] = [rankOf(kind), rankOf(finished.result)];
    if (rank !== finishedRank) return rank < finishedRank;
    return !isEnding(kind) && !(stageOf(kind) === "selling" && at > finished.endedAt);
};

const isNextStep = (skin: SkinInProgress, { kind, at }: SkinEntry): boolean => {
    const [rank, skinRank] = [rankOf(kind), STAGES.indexOf(skin.stage)];
    if (rank !== skinRank) return rank > skinRank;
    const isFurther = orderOf(kind) >= orderOf(skin.step);
    if (skin.stage === "bidding") return at >= skin.stepAt;
    return isFurther || (STARTS_AGAIN.includes(kind) && at > skin.stepAt);
};

const skinFor = (state: ActivityState, entry: SkinEntry): SkinInProgress => {
    const { itemId, itemName, kind, at } = entry;
    const skin = findSkin(state, itemId) ?? blankSkin({ itemId, itemName, stage: stageOf(kind), step: kind }, at);
    const named = { ...skin, itemName: skin.itemName ?? itemName, firstSeenAt: Math.min(skin.firstSeenAt, at) };
    return isNextStep(skin, entry) ? { ...named, stage: stageOf(kind), step: kind, stepAt: at } : named;
};

export const updateSkin = (
    state: ActivityState,
    entry: SkinEntry,
    change: (skin: SkinInProgress) => Partial<SkinInProgress>,
): ActivityState => {
    if (!findSkin(state, entry.itemId) && isLate(state, entry)) return state;
    const skin = skinFor(state, entry);
    const others = state.skins.filter(({ itemId }) => itemId !== entry.itemId);
    const position = findSkin(state, entry.itemId)
        ? state.skins.findIndex(({ itemId }) => itemId === entry.itemId)
        : others.length;
    return {
        ...state,
        skins: others.toSpliced(position, 0, { ...skin, ...change(skin) }).slice(-MAX_SKINS),
        finished: state.finished.filter(({ itemId }) => itemId !== entry.itemId),
    };
};

type Ending = Pick<FinishedSkin, "priceCents" | "profitCents">;

export const finishSkin = (state: ActivityState, entry: SkinEntry, ending: Ending): ActivityState => {
    if (isLate(state, entry)) return state;
    const { itemId, itemName, kind, at } = entry;
    const known = findSkin(state, itemId);
    const earlier = state.finished.find((finished) => finished.itemId === itemId);
    const finished: FinishedSkin = {
        itemId,
        itemName: known?.itemName ?? earlier?.itemName ?? itemName,
        imageUrl: known?.details?.imageUrl ?? earlier?.imageUrl ?? null,
        result: kind,
        priceCents: ending.priceCents ?? known?.priceCents ?? earlier?.priceCents ?? null,
        profitCents: ending.profitCents,
        endedAt: at,
    };
    const others = state.finished.filter((other) => other.itemId !== itemId);
    return {
        ...state,
        skins: state.skins.filter((skin) => skin.itemId !== itemId),
        finished: [finished, ...others]
            .toSorted((first, second) => second.endedAt - first.endedAt)
            .slice(0, MAX_FINISHED),
    };
};

export const noteOutcome = (state: ActivityState, entry: SkinEntry, result: OutcomeResult): ActivityState => {
    const known = state.outcomes.find(({ itemId }) => itemId === entry.itemId);
    if (known?.result === result || known?.result === "won") return state;
    const others = state.outcomes.filter(({ itemId }) => itemId !== entry.itemId);
    return { ...state, outcomes: [...others, { itemId: entry.itemId, result, at: entry.at }].slice(-MAX_OUTCOMES) };
};
