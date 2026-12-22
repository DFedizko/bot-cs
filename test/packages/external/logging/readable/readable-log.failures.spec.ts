import { ReadableLogFormatter } from "@/packages/external/logging/readable/readable-log.formatter";
import {
    AUCTION_ID,
    BUG_MESSAGE,
    ITEM_NAME,
    LINE_CLOCK,
    PROVIDER_MESSAGE,
    bidPlacedLine,
    bidRejectedLine,
    commandFailedLine,
    itemApprovedLine,
    logLine,
    saleAlertLine,
} from "./__mocks__/log-lines.mock";

const RED_BACKGROUND = "\x1b[1;97;41m";
const GREEN = "\x1b[1;32m";
const YELLOW = "\x1b[1;33m";
const DIM = "\x1b[2m";
const ESCAPE = "\x1b";
const MAX_STACK_LINES = 8;
const FRAMES = 30;
const PLAIN = { colors: false, root: "/bot" };
const COLORED = { colors: true, root: "/bot" };

const linesOf = (text: string): string[] => text.split("\n");

describe("ReadableLogFormatter with failures", () => {
    describe("Warnings and errors", () => {
        it("Should show the status and the provider's message of a refused call", () => {
            const text = new ReadableLogFormatter(PLAIN).format(bidRejectedLine());

            expect(text).toContain(
                `! BID REJECTED            deposit ${AUCTION_ID}   0.90   HTTP 400: ${PROVIDER_MESSAGE}`,
            );
        });

        it("Should keep the body and the stack of a refused call out", () => {
            const text = new ReadableLogFormatter(PLAIN).format(bidRejectedLine());

            expect([text.includes("bid_already_placed"), linesOf(text).length]).toEqual([false, 1]);
        });

        it("Should find the refusal in the error's cause", () => {
            const cause = { message: "Request failed", httpStatus: 429, responseBody: { message: PROVIDER_MESSAGE } };

            const text = new ReadableLogFormatter(PLAIN).format(commandFailedLine({ cause }));

            expect(linesOf(text)[0]).toContain(`HTTP 429: ${PROVIDER_MESSAGE}`);
        });

        it("Should not show a web page as the provider's message", () => {
            const err = { message: "Bad gateway", httpStatus: 502, responseBody: "<html>nginx</html>" };

            const text = new ReadableLogFormatter(PLAIN).format(commandFailedLine(err));

            expect(linesOf(text)[0]).toContain("HTTP 502: Bad gateway");
        });

        it("Should show the error's message on the line and its stack below", () => {
            const text = new ReadableLogFormatter(PLAIN).format(commandFailedLine());

            expect(linesOf(text)).toEqual([
                `${LINE_CLOCK} ✗ COMMAND FAILED          auction ${AUCTION_ID}   ${BUG_MESSAGE}`,
                "           at handle (src/handler.ts:12:3)",
                "           at dispatch (src/bus.ts:9:1)",
            ]);
        });

        it("Should say what caused the error", () => {
            const cause = { type: "Error", message: "socket closed" };

            const text = new ReadableLogFormatter(PLAIN).format(commandFailedLine({ cause }));

            expect(linesOf(text).at(-1)).toBe("           caused by socket closed");
        });

        it("Should shorten a long stack", () => {
            const stack = `Error\n${"    at frame (/bot/a.ts:1:1)\n".repeat(FRAMES)}`;

            const text = new ReadableLogFormatter(PLAIN).format(commandFailedLine({ stack }));

            expect(linesOf(text).length).toBeLessThanOrEqual(MAX_STACK_LINES);
        });

        it("Should show a message that doesn't fit on the line in full below it", () => {
            const message = `This item can't be bought because ${"the seller changed it ".repeat(2)}today.`;
            const err = { message: "Refused", httpStatus: 400, responseBody: { message } };

            const text = new ReadableLogFormatter(PLAIN).format(commandFailedLine(err));

            expect(linesOf(text)[1]).toBe(`           HTTP 400: ${message}`);
        });

        it("Should show a message below when nothing of it fits on the line", () => {
            const reason = "a very long reason that takes the rest of the line. ".repeat(3);

            const text = new ReadableLogFormatter(PLAIN).format(
                commandFailedLine({ stack: "" }).replace("{", `{"reason":"${reason}",`),
            );

            expect(linesOf(text).at(-1)).toBe(`           ${BUG_MESSAGE}`);
        });

        it("Should add no empty line below an event with a very long name", () => {
            const text = new ReadableLogFormatter(PLAIN).format(logLine({ event: "stock.listed_".repeat(FRAMES) }));

            expect(linesOf(text)).toHaveLength(1);
        });

        it("Should line up a failure without an item with the others", () => {
            const err = { message: BUG_MESSAGE };

            const text = new ReadableLogFormatter(PLAIN).format(logLine({ event: "command.failed", err }));

            expect(text).toBe(`${LINE_CLOCK}   COMMAND FAILED          ${BUG_MESSAGE}`);
        });

        it("Should mark an alert in words", () => {
            const text = new ReadableLogFormatter(PLAIN).format(saleAlertLine());

            expect(text).toContain("!!! ALERT !!! SALE CANCELLED BY UNKNOWN PARTY");
        });
    });

    describe("Colors", () => {
        it.each([
            ["a good outcome", bidPlacedLine(), GREEN],
            ["a warning", bidRejectedLine(), YELLOW],
            ["an alert", saleAlertLine(), RED_BACKGROUND],
        ])("Should color %s by its meaning", (_, line, color) => {
            const text = new ReadableLogFormatter(COLORED).format(line);

            expect(text).toContain(color);
        });

        it("Should dim the stack", () => {
            const text = new ReadableLogFormatter(COLORED).format(commandFailedLine());

            expect(linesOf(text)[1]?.startsWith(DIM)).toBe(true);
        });

        it("Should write no escape sequence when colors are off", () => {
            const text = new ReadableLogFormatter(PLAIN).format(saleAlertLine());

            expect(text).not.toContain(ESCAPE);
        });
    });

    describe("Unsafe or broken input", () => {
        it.each([
            ["an item name", { itemName: "Case\x1b[2J\x07" }],
            ["an event name", { event: "bid\x1b]0;title\x07.placed" }],
            ["a field name", { "note\x1b[31m": "text" }],
            ["a value", { note: "\x9b31mtext\u202e" }],
            ["an error", { err: { message: "bad\x1b[2J\rnews", stack: "Error\n    at x\x1b[2J (a.ts:1:1)" } }],
        ])("Should not let %s control the terminal", (_, fields) => {
            const text = new ReadableLogFormatter(PLAIN).format(logLine({ event: "stock.listed", ...fields }));

            expect(text.replaceAll("\n", "")).not.toMatch(/[\p{Cc}\u202e]/u);
        });

        it("Should keep a message of several lines on one line", () => {
            const text = new ReadableLogFormatter(PLAIN).format(commandFailedLine({ message: "one\ntwo", stack: "" }));

            expect(text).toContain("one two");
        });

        it.each(["not json", '{"level":30,', "[1,2]", "null", "7"])("Should print the raw line %s", (line) => {
            const text = new ReadableLogFormatter(PLAIN).format(line);

            expect(text).toBe(line);
        });

        it("Should print a raw line without its control characters taking effect", () => {
            const text = new ReadableLogFormatter(PLAIN).format("broken \x1b[2J line");

            expect(text).toBe("broken \\x1b[2J line");
        });

        it.each([
            ["a wrong time", { time: "yesterday", event: "stock.listed" }],
            ["no event", { event: undefined, note: "text" }],
            ["an error that is text", { event: "stock.listed", err: "text" }],
            ["an event that isn't text", { event: { name: "x" }, note: "text" }],
        ])("Should still print a line with %s", (_, fields) => {
            const text = new ReadableLogFormatter(PLAIN).format(logLine(fields));

            expect(text.length).toBeGreaterThan(LINE_CLOCK.length);
        });

        it("Should print the raw line when formatting fails", () => {
            const formatter = new ReadableLogFormatter({ ...PLAIN, root: undefined as unknown as string });

            const text = formatter.format(commandFailedLine());

            expect(text).toBe(commandFailedLine());
        });
    });

    it("Should show the name of a refused bid's item", () => {
        const formatter = new ReadableLogFormatter(PLAIN);
        formatter.format(itemApprovedLine());

        const text = formatter.format(bidRejectedLine());

        expect(text).toContain(ITEM_NAME);
    });
});
