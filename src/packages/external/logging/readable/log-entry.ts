import type { LogFields } from "@/packages/application/logger";
import { LogFailure } from "./log-failure";
import { toneOf, type LogTone } from "./log-tone";
import { LogValueFormatter, type LogMoment } from "./log-value.formatter";
import { HIDDEN_FIELDS, LABELS_BY_OUTCOME, MAIN_AMOUNTS, MAIN_FIELDS_BY_EVENT, MAIN_WORDS } from "./log-wording";

type Part = { field: string; text: string };

const OUTCOME = "outcome";
const STATUS = "status";
const VALUE_COLUMNS = 48;
const SERIOUS_COLUMNS = 400;
const UNNAMED_EVENT = "log";
const UNKNOWN_CLOCK = "--:--:--";
const TOPIC_SEPARATOR = ".";
const ENDS_WITH_MAX = /(^|_)max$/;
const MAX_FIELDS = ["maxBid", "maxPrice"] as const;
const SUBJECT_FIELDS = ["depositId", "auctionId", "tradeId", "purchaseId"] as const;

export class LogEntry {
    readonly tone: LogTone;
    readonly failure: LogFailure;
    private readonly event: string;
    private readonly moment: LogMoment;
    private readonly values: LogValueFormatter;

    constructor(
        private readonly fields: LogFields,
        root: string,
    ) {
        const { event, time } = fields;
        this.event = typeof event === "string" && event !== "" ? event : UNNAMED_EVENT;
        this.moment = { topic: this.event.split(TOPIC_SEPARATOR)[0] ?? this.event, at: new Date(String(time)) };
        this.tone = toneOf(fields);
        this.values = new LogValueFormatter(this.isSerious() ? SERIOUS_COLUMNS : VALUE_COLUMNS);
        this.failure = new LogFailure(fields, root);
    }

    isSerious(): boolean {
        return this.tone === "error" || this.tone === "alert";
    }

    clock(): string {
        const { at } = this.moment;
        return Number.isNaN(at.getTime()) ? UNKNOWN_CLOCK : LogValueFormatter.clockOf(at);
    }

    label(): string {
        return this.outcomeLabel() ?? LogValueFormatter.wordsOf(this.event).toUpperCase();
    }

    subject(): string {
        const field = this.subjectField();
        return field === undefined ? "" : this.values.describe(field, this.fields[field], this.moment);
    }

    mainTexts(): string[] {
        const { msg } = this.fields;
        const message = this.failure.message() ?? (typeof msg === "string" ? msg : "");
        return [...this.mainParts().map(({ text }) => text), message].filter(
            (text, index, texts) => text !== "" && texts.lastIndexOf(text) === index,
        );
    }

    extraTexts(isNamed: boolean): string[] {
        const shown = [
            ...this.mainParts().map(({ field }) => field),
            ...(isNamed ? [] : [this.subjectField()]),
            ...(this.failure.isRefusedCall() ? [STATUS] : []),
        ];
        const { depositId, auctionId, tradeId, purchaseId, ...others } = this.fields;
        const entries = Object.entries({ ...others, depositId, auctionId, tradeId, purchaseId });
        const isNested = ([, value]: [string, unknown]) => typeof value === "object";
        return [...entries.filter((entry) => !isNested(entry)), ...entries.filter(isNested)]
            .filter(([field]) => !HIDDEN_FIELDS.has(field) && !shown.includes(field))
            .map(([field, value]) => this.values.describe(field, value, this.moment))
            .filter((text) => text !== "");
    }

    private outcomeLabel(): string | undefined {
        const { outcome } = this.fields;
        const labels = Object.hasOwn(LABELS_BY_OUTCOME, this.event) ? LABELS_BY_OUTCOME[this.event] : undefined;
        return labels && typeof outcome === "string" && Object.hasOwn(labels, outcome) ? labels[outcome] : undefined;
    }

    private subjectField(): string | undefined {
        return SUBJECT_FIELDS.find((field) => typeof this.fields[field] === "number");
    }

    private mainParts(): Part[] {
        return [...this.amountParts(), ...this.eventParts(), ...this.wordParts()];
    }

    private amountParts(): Part[] {
        const field = MAIN_AMOUNTS.find(
            (amount) => typeof this.fields[amount] === "number" && LogValueFormatter.isMoney(amount, this.moment),
        );
        return field === undefined ? [] : [{ field, text: this.textOf(field) }];
    }

    private textOf(field: string): string {
        return this.values.format(field, this.fields[field], this.moment);
    }

    private eventParts(): Part[] {
        const known = Object.hasOwn(MAIN_FIELDS_BY_EVENT, this.event) ? MAIN_FIELDS_BY_EVENT[this.event] : undefined;
        return (known ?? []).map((field) => ({
            field,
            text: this.values.describe(field, this.fields[field], this.moment),
        }));
    }

    private wordParts(): Part[] {
        return MAIN_WORDS.filter((field) => typeof this.fields[field] === "string").map((field) => ({
            field,
            text: this.wordsIn(field),
        }));
    }

    private wordsIn(field: string): string {
        if (field === OUTCOME && this.outcomeLabel() !== undefined) return "";
        const reason = String(this.fields[field]);
        const max = MAX_FIELDS.find((limit) => typeof this.fields[limit] === "number");
        const words = LogValueFormatter.reasonOf(reason);
        return max !== undefined && ENDS_WITH_MAX.test(reason) ? `${words} ${this.textOf(max)}` : words;
    }
}
