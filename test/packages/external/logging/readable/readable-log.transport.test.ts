import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";
import pino, { type TransportMultiOptions } from "pino";
import { logDestinations } from "@/packages/external/logging/log-destinations";
import { BUG_MESSAGE, ITEM_NAME, LINE_CLOCK, commandFailedLine, itemApprovedLine } from "./__mocks__/log-lines.mock";

const TERMINAL_FILE = "terminal.txt";
const LOG_FOLDER = "logs";
const LINES = [itemApprovedLine(), commandFailedLine()];

let directory: string;

const destinationsIn = (folder: string): TransportMultiOptions => {
    const { targets } = logDestinations({
        level: "info",
        directory: join(folder, LOG_FOLDER),
        retentionDays: 1,
        isTerminal: true,
        colors: false,
    });
    const [stdout, ...files] = targets;
    const options = { colors: false, destination: join(folder, TERMINAL_FILE) };
    return { targets: [{ ...stdout, options }, ...files] as TransportMultiOptions["targets"] };
};

const writeLines = async (folder: string): Promise<void> => {
    const stream = pino.transport(destinationsIn(folder));
    LINES.forEach((line) => stream.write(`${line}\n`));
    stream.end();
    await once(stream, "close");
};

const logFileOf = async (folder: string): Promise<string> => {
    const [name = ""] = await readdir(join(folder, LOG_FOLDER));
    return readFile(join(folder, LOG_FOLDER, name), "utf8");
};

describe("readableLogTransport", () => {
    beforeEach(async () => {
        directory = await mkdtemp(join(tmpdir(), "readable-log-"));
    });

    afterEach(() => rm(directory, { recursive: true, force: true }));

    it("Should write readable lines from the log worker", async () => {
        await writeLines(directory);

        const [approved, failed] = (await readFile(join(directory, TERMINAL_FILE), "utf8")).split("\n");
        expect([
            approved?.includes(ITEM_NAME),
            approved?.startsWith(LINE_CLOCK),
            failed?.includes(BUG_MESSAGE),
        ]).toEqual([true, true, true]);
    });

    it("Should leave the log file as the JSON lines it was given", async () => {
        await writeLines(directory);

        const file = await logFileOf(directory);
        expect(file).toBe(`${LINES.join("\n")}\n`);
    });
});
