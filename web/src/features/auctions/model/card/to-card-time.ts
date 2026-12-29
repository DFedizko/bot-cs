import { isEnding } from "../activity/is-ending";
import type { SkinInProgress } from "../activity/skin-in-progress";
import type { StepName } from "../activity/skin-step";
import { isAuctionRunning } from "./is-auction-running";

export type CardTime =
    | { kind: "countdown"; to: number; from: number; label: string; isAuction: boolean }
    | { kind: "elapsed"; since: number; label: string }
    | { kind: "moment"; at: number; label: string }
    | { kind: "unknown"; label: string };

const PAST_LABELS: Partial<Record<StepName, string>> = { left: "left at", bought: "bought at" };
const DEADLINE_LABELS: Partial<Record<StepName, string>> = {
    awaiting_offer: "to deliver",
    buyer_found: "to send",
    sale_offer_sent: "to accept",
    held: "until paid",
};
const ELAPSED_LABELS: Partial<Record<StepName, string>> = { listed: "listed", held: "held" };

export function toCardTime(skin: SkinInProgress): CardTime {
    const { step, stepAt, endsAt, until, firstSeenAt } = skin;
    if (isAuctionRunning(skin)) {
        if (endsAt === null) return { kind: "unknown", label: "end not given" };
        return { kind: "countdown", to: endsAt, from: firstSeenAt, label: "left", isAuction: true };
    }
    if (step === "won" || step === "bought" || isEnding(step))
        return { kind: "moment", at: stepAt, label: PAST_LABELS[step] ?? "ended at" };
    if (until !== null)
        return { kind: "countdown", to: until, from: stepAt, label: DEADLINE_LABELS[step] ?? "left", isAuction: false };
    return { kind: "elapsed", since: stepAt, label: ELAPSED_LABELS[step] ?? "waiting" };
}
