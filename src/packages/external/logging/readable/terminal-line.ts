import type { LogTone } from "./log-tone";
import { TerminalText } from "./terminal-text";

type Style = LogTone | "plain" | "name" | "dim";

const RESET = "\x1b[0m";
const CODES: Readonly<Record<Style, string>> = {
    good: "\x1b[1;32m",
    neutral: "\x1b[1;36m",
    warning: "\x1b[1;33m",
    error: "\x1b[1;31m",
    alert: "\x1b[1;97;41m",
    name: "\x1b[1m",
    dim: "\x1b[2m",
    plain: "",
};
const ELLIPSIS = "…";
const EXTRA_GAP = " · ";
const RESERVED_COLUMNS = 2;
const MIN_CLIPPED_COLUMNS = 8;

export class TerminalLine {
    static readonly MAX_COLUMNS = 120;
    private text = "";
    private columns = 0;
    private isFull = false;
    private readonly cut: string[] = [];
    private readonly skipped: string[] = [];
    private hasExtra = false;

    constructor(
        private readonly hasColors: boolean,
        private readonly background?: Style,
    ) {}

    add(text: string, style: Style = "plain", gap = ""): this {
        const room = this.roomAfter(gap);
        if (text === "") return this;
        if (this.isFull || room < Math.min(MIN_CLIPPED_COLUMNS, TerminalText.widthOf(text))) return this.cutOut(text);
        const clipped = TerminalText.clip(text, room);
        this.isFull = clipped !== text;
        if (this.isFull) this.cut.push(text);
        return this.append(gap, clipped, style);
    }

    addExtra(text: string, firstGap: string): this {
        const gap = this.hasExtra ? EXTRA_GAP : firstGap;
        if (this.isFull || TerminalText.widthOf(text) > this.roomAfter(gap)) return this.skip(text);
        this.hasExtra = true;
        return this.append(gap, text, "dim");
    }

    cutTexts(): readonly string[] {
        return this.cut;
    }

    skippedExtras(): string {
        return this.skipped.join(EXTRA_GAP);
    }

    toString(): string {
        const text = this.text.trimEnd();
        return this.cut.length + this.skipped.length > 0 && !this.isFull
            ? `${text} ${this.paint(ELLIPSIS, this.background ?? "dim")}`
            : text;
    }

    private roomAfter(gap: string): number {
        return TerminalLine.MAX_COLUMNS - this.columns - gap.length - RESERVED_COLUMNS;
    }

    private cutOut(text: string): this {
        this.cut.push(text);
        return this;
    }

    private skip(text: string): this {
        this.skipped.push(text);
        return this;
    }

    private append(gap: string, text: string, style: Style): this {
        this.columns += gap.length + TerminalText.widthOf(text);
        this.text += this.background ? this.paint(gap + text, this.background) : gap + this.paint(text, style);
        return this;
    }

    private paint(text: string, style: Style): string {
        const code = CODES[style];
        return this.hasColors && code !== "" ? `${code}${text}${RESET}` : text;
    }
}
