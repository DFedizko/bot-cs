import type { LogFields } from "@/packages/application/logger";
import { GOOD_WORDS, NEGATIONS } from "./log-wording";

const WARN_LEVEL = 40;
const ERROR_LEVEL = 50;
const OUTCOME_FIELDS = ["outcome", "fact"] as const;
const WORD_SEPARATOR = /[._]/;

export type LogTone = "good" | "neutral" | "warning" | "error" | "alert";

export const toneOf = (fields: LogFields): LogTone => {
    const level = Number(fields.level);
    if (fields.alert) return "alert";
    if (level >= ERROR_LEVEL) return "error";
    if (level >= WARN_LEVEL) return "warning";
    return isGoodOutcome(fields) ? "good" : "neutral";
};

const isGoodOutcome = (fields: LogFields): boolean => {
    const words = [fields.event, ...OUTCOME_FIELDS.map((field) => fields[field])]
        .filter((text) => typeof text === "string")
        .flatMap((text) => text.split(WORD_SEPARATOR));
    return words.some((word) => GOOD_WORDS.has(word)) && !words.some((word) => NEGATIONS.has(word));
};
