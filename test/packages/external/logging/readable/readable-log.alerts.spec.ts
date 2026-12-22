import { ReadableLogFormatter } from "@/packages/external/logging/readable/readable-log.formatter";
import { TerminalLine } from "@/packages/external/logging/readable/terminal-line";
import { AUCTION_ID, bidRejectedLine, commandFailedLine, logLine } from "./__mocks__/log-lines.mock";

const ERROR = 50;
const INFO = 30;
const LONG_REASON = `The marketplace sent no buyer for it, ${"so the item can't be delivered yet, ".repeat(4)}act now.`;
const HUGE_TEXT = "word ".repeat(1000);
const MAX_LINES = 8;
const INDENT = /\n\s+/g;

let formatter: ReadableLogFormatter;

const alertLine = (fields: Record<string, unknown>) =>
    logLine({ level: ERROR, event: "deposit.not_delivered", depositId: AUCTION_ID, alert: "deposit", ...fields });
const unwrapped = (text: string): string => text.replace(INDENT, " ");

describe("ReadableLogFormatter with alerts and long failures", () => {
    beforeEach(() => {
        formatter = new ReadableLogFormatter({ colors: false, root: "/bot" });
    });

    it("Should show the whole reason of an alert that has no error", () => {
        const text = formatter.format(alertLine({ reason: LONG_REASON }));

        expect(unwrapped(text)).toContain(LONG_REASON);
    });

    it.each(["errorMessage", "consequence"])("Should show the whole %s of an alert", (field) => {
        const text = formatter.format(alertLine({ [field]: LONG_REASON }));

        expect(unwrapped(text)).toContain(LONG_REASON);
    });

    it("Should show the whole message of a long error", () => {
        const text = formatter.format(commandFailedLine({ message: LONG_REASON }));

        expect(unwrapped(text)).toContain(LONG_REASON);
    });

    it("Should keep every line within the terminal", () => {
        const text = formatter.format(alertLine({ reason: LONG_REASON, errorMessage: LONG_REASON }));

        expect(text.split("\n").every((line) => Bun.stringWidth(line) <= TerminalLine.MAX_COLUMNS)).toBe(true);
    });

    it("Should limit how much a huge text takes", () => {
        const text = formatter.format(alertLine({ errorMessage: HUGE_TEXT }));

        expect([text.split("\n").length <= MAX_LINES, text.endsWith("…")]).toEqual([true, true]);
    });

    it("Should keep an ordinary event on one line", () => {
        const text = formatter.format(logLine({ level: INFO, event: "stock.listed", note: LONG_REASON }));

        expect(text).not.toContain("\n");
    });

    it("Should show the status of a refused call once", () => {
        const text = formatter.format(bidRejectedLine());

        expect(text).not.toContain("status 400");
    });
});
