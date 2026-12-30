import type { RefusalReason } from "../activity/skin-in-progress";

export const REFUSAL_WORDS: Readonly<Record<RefusalReason, string>> = {
    already_placed: "bid already placed",
    blocked: "seller blocked",
    locked: "auction locked",
    low_balance: "balance too low",
    refused: "marketplace refused",
    no_answer: "no answer",
};
