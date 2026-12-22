import type { LogFields } from "@/packages/application/logger";
import { ItemNameMemory } from "./item-name.memory";
import { LogEntry } from "./log-entry";
import type { LogTone } from "./log-tone";
import { TerminalLine } from "./terminal-line";
import { TerminalText } from "./terminal-text";

export type ReadableLogOptions = { colors: boolean; root: string };

const MARKS: Readonly<Record<LogTone, string>> = { good: "✓", neutral: " ", warning: "!", error: "✗", alert: "✗" };
const ALERT_PREFIX = "!!! ALERT !!! ";
const LABEL_COLUMNS = 22;
const LABEL_GAP = "  ";
const COLUMN_GAP = "   ";
const MAX_NAME_COLUMNS = 45;
const DETAIL_INDENT = " ".repeat("00:00:00".length + COLUMN_GAP.length);

const DETAIL_COLUMNS = 105;
const MAX_DETAIL_LINES = 4;

export class ReadableLogFormatter {
    private readonly names = new ItemNameMemory();

    constructor(private readonly options: ReadableLogOptions) {}

    format(line: string): string {
        try {
            const fields: unknown = JSON.parse(line);
            return this.isRecord(fields) ? this.formatFields(fields) : TerminalText.escape(line);
        } catch {
            return TerminalText.escape(line);
        }
    }

    private isRecord(value: unknown): value is LogFields {
        return typeof value === "object" && value !== null && !Array.isArray(value);
    }

    private formatFields(fields: LogFields): string {
        const entry = new LogEntry(fields, this.options.root);
        const header = this.headerOf(entry, this.names.nameOf(fields));
        return [header.toString(), ...this.lostTextsOf(entry, header), ...this.stackOf(entry)].join("\n");
    }

    private headerOf(entry: LogEntry, name: string | undefined): TerminalLine {
        const { tone } = entry;
        const subject = TerminalText.clip(TerminalText.clean(name ?? entry.subject()), MAX_NAME_COLUMNS);
        const mainTexts = entry.mainTexts().map((text) => TerminalText.clean(text));
        const line = new TerminalLine(this.options.colors, tone === "alert" ? tone : undefined)
            .add(entry.clock(), "dim")
            .add(`${MARKS[tone]} ${this.labelOf(entry).padEnd(LABEL_COLUMNS)}`, tone, " ")
            .add(subject, "name", LABEL_GAP);
        const firstGap = subject === "" ? LABEL_GAP : COLUMN_GAP;
        mainTexts.forEach((text, index) => line.add(text, "plain", index === 0 ? firstGap : COLUMN_GAP));
        const extraGap = mainTexts.length === 0 ? firstGap : COLUMN_GAP;
        entry.extraTexts(name !== undefined).forEach((text) => line.addExtra(TerminalText.clean(text), extraGap));
        return line;
    }

    private labelOf(entry: LogEntry): string {
        return TerminalText.clean(entry.tone === "alert" ? `${ALERT_PREFIX}${entry.label()}` : entry.label());
    }

    private lostTextsOf(entry: LogEntry, header: TerminalLine): string[] {
        const isOrdinary = entry.tone === "good" || entry.tone === "neutral";
        if (isOrdinary) return [];
        const texts = [...header.cutTexts(), entry.isSerious() ? header.skippedExtras() : ""];
        const lines = texts.flatMap((text) => TerminalText.wrap(text, DETAIL_COLUMNS, MAX_DETAIL_LINES));
        return lines.filter((line) => line !== "").map((line) => this.detailLine(line, "plain"));
    }

    private stackOf(entry: LogEntry): string[] {
        if (entry.failure.isRefusedCall() && !entry.isSerious()) return [];
        return entry.failure.details().map((detail) => this.detailLine(TerminalText.clean(detail), "dim"));
    }

    private detailLine(text: string, style: "plain" | "dim"): string {
        return new TerminalLine(this.options.colors).add(`${DETAIL_INDENT}${text}`, style).toString();
    }
}
