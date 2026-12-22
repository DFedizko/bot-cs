const UNSAFE = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\p{Cs}]/gu;
const LINE_SPACE = /[\s\u2028\u2029]+/g;
const HEX = 16;
const BYTE_LIMIT = 0x100;
const BYTE_DIGITS = 2;
const UNICODE_DIGITS = 4;
const ELLIPSIS = "…";
const MAX_UNITS_PER_COLUMN = 4;

type Clipped = { text: string; columns: number; isFull: boolean };

export class TerminalText {
    static escape(text: string): string {
        return text.replace(UNSAFE, (character) => TerminalText.escapeOf(character));
    }

    static clean(text: string): string {
        return TerminalText.escape(text.replace(LINE_SPACE, " ").trim());
    }

    static widthOf(text: string): number {
        return Bun.stringWidth(text);
    }

    static clip(text: string, columns: number): string {
        const start = text.slice(0, columns * MAX_UNITS_PER_COLUMN);
        if (start === text && TerminalText.widthOf(text) <= columns) return text;
        return `${TerminalText.takeColumns(start, columns - ELLIPSIS.length)}${ELLIPSIS}`;
    }

    static wrap(text: string, columns: number, maxLines: number): string[] {
        const lines = text
            .slice(0, columns * MAX_UNITS_PER_COLUMN * maxLines)
            .split(" ")
            .reduce<string[]>((wrapped, word) => TerminalText.addWord(wrapped, word, columns), []);
        const shown = lines.slice(0, maxLines).map((line) => TerminalText.clip(line, columns));
        return lines.length > maxLines ? [...shown.slice(0, -1), TerminalText.cutEnd(shown.at(-1), columns)] : shown;
    }

    private static addWord(lines: string[], word: string, columns: number): string[] {
        const longer = `${lines.at(-1) ?? ""} ${word}`.trimStart();
        if (lines.length > 0 && TerminalText.widthOf(longer) > columns) return [...lines, word];
        return [...lines.slice(0, -1), longer];
    }

    private static cutEnd(line = "", columns: number): string {
        return `${TerminalText.takeColumns(line, columns - ELLIPSIS.length)}${ELLIPSIS}`;
    }

    private static escapeOf(character: string): string {
        const code = character.codePointAt(0) ?? 0;
        if (code < BYTE_LIMIT) return `\\x${code.toString(HEX).padStart(BYTE_DIGITS, "0")}`;
        return `\\u${code.toString(HEX).padStart(UNICODE_DIGITS, "0")}`;
    }

    private static takeColumns(text: string, columns: number): string {
        const nothing: Clipped = { text: "", columns: 0, isFull: false };
        return Array.from(text).reduce((taken, character) => TerminalText.append(taken, character, columns), nothing)
            .text;
    }

    private static append(taken: Clipped, character: string, limit: number): Clipped {
        const columns = taken.columns + TerminalText.widthOf(character);
        if (taken.isFull || columns > limit) return { ...taken, isFull: true };
        return { text: taken.text + character, columns, isFull: false };
    }
}
