import { prettyFactory } from "pino-pretty";
import { terminalLogOptions } from "@/packages/external/logging/terminal-log.transport";

const INFO = 30;
const ERROR = 50;
const ITEM_NAME = "Dreams & Nightmares Case";
const ERROR_MESSAGE = "accounts is not iterable";
const RED_BACKGROUND = "\x1b[41m";
const TIME = new Date(2026, 10, 22, 13, 0, 22).toISOString();
const INTERNAL_FIELDS = { service: "bot-cs", severity: "info", traceId: "t", spanId: "s", accountId: 42, command: "c" };

const format = (fields: Record<string, unknown>, colorize = false): string =>
    String(
        prettyFactory({ ...terminalLogOptions, colorize })(
            JSON.stringify({ level: INFO, time: TIME, ...INTERNAL_FIELDS, ...fields }),
        ),
    );

describe("terminalLogOptions", () => {
    it.each(["itemName", "marketHashName"])("Should write an event on one line with the item's %s", (field) => {
        const text = format({ event: "bid.placed", [field]: ITEM_NAME, bidValue: 90 });

        expect(text).toMatch(/^\[13:00:22\] INFO: bid\.placed +Dreams & Nightmares Case {"bidValue":90}\n$/);
    });

    it("Should give an alert a red background", () => {
        const text = format({ level: ERROR, event: "sale.cancel_failed", alert: "sale" }, true);

        expect(text).toContain(`${RED_BACKGROUND}sale.cancel_failed`);
    });

    it("Should show only the message of an error", () => {
        const err = { type: "TypeError", message: ERROR_MESSAGE, stack: "Error\n    at a.ts", cause: { message: "x" } };

        const text = format({ level: ERROR, event: "command.failed", err, msg: ERROR_MESSAGE });

        expect(text).toMatch(/^\[13:00:22\] ERROR: command\.failed +accounts is not iterable *\n$/);
    });

    it("Should show a thrown value that isn't an error", () => {
        const text = format({ level: ERROR, event: "process.unhandled_rejection", err: "timed out" });

        expect(text).toContain("timed out");
    });

    it("Should not let an item name control the terminal", () => {
        const text = format({ event: "item.approved", itemName: "Case\x1b[2J\x9b2J\nfake" });

        expect(text.trimEnd()).not.toMatch(/\p{Cc}/u);
    });
});
