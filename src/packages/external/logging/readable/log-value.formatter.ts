import type { LogFields } from "@/packages/application/logger";
import { FOREIGN_FIELDS, MONEY_FIELDS, MONEY_FIELDS_BY_TOPIC } from "./log-wording";
import { TerminalText } from "./terminal-text";

export type LogMoment = { topic: string; at: Date; isForeign?: boolean };

const CENTS_PER_COIN = 100;
const COIN_DECIMALS = 2;
const CENTS_FIELD = /Cents$/;
const PERCENTAGE_FIELD = /Percentage$/;
const TIME_FIELD = /(At|AtMs|Until|deadline|since)$/;
const DURATION_FIELD = /Ms$/;
const UNIT_SUFFIX = /(Cents|Percentage|AtMs|Ms|Id)$/;
const TIME_MS_SUFFIX = "AtMs";
const TIME_SUFFIX = "At";
const WORD_START = /([a-z0-9])([A-Z])/g;
const SEPARATORS = /[_.]+/g;
const CODE_NAME = /^[A-Za-z][A-Za-z0-9]*(_[A-Za-z0-9]+)*$/;
const MS_PER_SECOND = 1_000;
const MS_PER_MINUTE = 60_000;
const MS_PER_HOUR = 3_600_000;
const MINUTES_PER_HOUR = 60;
const EPOCH_MS_START = 1e12;
const TIME_DIGITS = 2;
const NUMBER_DECIMALS = 2;
const MAX_LISTED = 3;
const MAX_DEPTH = 1;
const YES = "yes";
const NO = "no";
const FOLDED_LIST = "[…]";
const FOLDED_OBJECT = "{…}";

export class LogValueFormatter {
    constructor(private readonly maxColumns: number) {}

    static wordsOf(name: string): string {
        return name.replace(WORD_START, "$1 $2").replace(SEPARATORS, " ").trim().toLowerCase();
    }

    static reasonOf(reason: string): string {
        return CODE_NAME.test(reason) ? LogValueFormatter.wordsOf(reason) : reason;
    }

    static clockOf(date: Date): string {
        return [date.getHours(), date.getMinutes(), date.getSeconds()].map(LogValueFormatter.pad).join(":");
    }

    static isMoney(field: string, { topic, isForeign }: LogMoment): boolean {
        if (isForeign) return false;
        if (MONEY_FIELDS.has(field) || CENTS_FIELD.test(field)) return true;
        return Object.hasOwn(MONEY_FIELDS_BY_TOPIC, topic) && !!MONEY_FIELDS_BY_TOPIC[topic]?.includes(field);
    }

    labelOf(field: string): string {
        const suffix = field.endsWith(TIME_MS_SUFFIX) ? TIME_SUFFIX : "";
        return LogValueFormatter.wordsOf(field.replace(UNIT_SUFFIX, suffix)) || field;
    }

    describe(field: string, value: unknown, moment: LogMoment, depth = 0): string {
        const text = this.format(field, value, moment, depth);
        return text === "" ? "" : `${this.labelOf(field)} ${text}`;
    }

    format(field: string, value: unknown, moment: LogMoment, depth = 0): string {
        if (value === null || value === undefined || value === "") return "";
        if (Array.isArray(value)) return this.formatList(field, value, moment, depth);
        if (typeof value === "object") return this.formatObject(value as LogFields, this.within(field, moment), depth);
        if (typeof value === "boolean") return value ? YES : NO;
        if (typeof value === "number" && LogValueFormatter.isMoney(field, moment)) return this.toCoins(value);
        if (PERCENTAGE_FIELD.test(field)) return `${String(value)}%`;
        if (TIME_FIELD.test(field)) return this.formatTime(value, moment.at);
        if (typeof value === "number") return this.formatNumber(field, value);
        return TerminalText.clip(String(value), this.maxColumns);
    }

    private static pad(part: number): string {
        return String(part).padStart(TIME_DIGITS, "0");
    }

    private formatList(field: string, values: unknown[], moment: LogMoment, depth: number): string {
        if (depth > MAX_DEPTH) return FOLDED_LIST;
        const listed = values.slice(0, MAX_LISTED).map((value) => this.format(field, value, moment, depth + 1));
        const more = values.length > MAX_LISTED ? [`+${values.length - MAX_LISTED} more`] : [];
        return this.join([...listed, ...more]);
    }

    private within(field: string, moment: LogMoment): LogMoment {
        return FOREIGN_FIELDS.has(field) ? { ...moment, isForeign: true } : moment;
    }

    private formatObject(fields: LogFields, moment: LogMoment, depth: number): string {
        const entries = Object.entries(fields);
        if (depth > MAX_DEPTH - 1 && entries.some(([, value]) => typeof value === "object")) return FOLDED_OBJECT;
        return this.join(entries.map(([field, value]) => this.describe(field, value, moment, depth + 1)));
    }

    private join(parts: string[]): string {
        return TerminalText.clip(parts.filter((part) => part !== "").join(", "), this.maxColumns);
    }

    private toCoins(cents: number): string {
        return (cents / CENTS_PER_COIN).toFixed(COIN_DECIMALS);
    }

    private formatTime(value: unknown, lineTime: Date): string {
        const isTime = typeof value === "string" || (typeof value === "number" && value >= EPOCH_MS_START);
        const time = new Date(isTime ? (value as string | number) : NaN);
        if (Number.isNaN(time.getTime())) return String(value);
        const clock = LogValueFormatter.clockOf(time);
        return time.toDateString() === lineTime.toDateString() ? clock : `${this.dayOf(time)} ${clock}`;
    }

    private dayOf(time: Date): string {
        return [time.getFullYear(), time.getMonth() + 1, time.getDate()].map(LogValueFormatter.pad).join("-");
    }

    private formatNumber(field: string, value: number): string {
        if (DURATION_FIELD.test(field)) return this.formatDuration(value);
        return String(Number.isInteger(value) ? value : Number(value.toFixed(NUMBER_DECIMALS)));
    }

    private formatDuration(ms: number): string {
        const seconds = Math.floor((ms % MS_PER_MINUTE) / MS_PER_SECOND);
        const minutes = Math.floor(ms / MS_PER_MINUTE);
        if (ms < MS_PER_SECOND) return `${Math.round(ms)}ms`;
        if (ms < MS_PER_MINUTE) return `${Number((ms / MS_PER_SECOND).toFixed(1))}s`;
        if (ms < MS_PER_HOUR) return `${minutes}m ${seconds}s`;
        return `${Math.floor(ms / MS_PER_HOUR)}h ${minutes % MINUTES_PER_HOUR}m`;
    }
}
