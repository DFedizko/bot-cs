import { logDestinations } from "@/packages/external/logging/log-destinations";

const DIRECTORY = "logs";
const RETENTION_DAYS = 14;
const LEVEL = "debug";
const STDOUT = 1;
const PIPE = false;
const TERMINAL = true;
const TERMINAL_TARGET = "terminal-log.transport.ts";
const settings = (isTerminal: boolean) => ({
    isTerminal,
    level: LEVEL,
    directory: DIRECTORY,
    retentionDays: RETENTION_DAYS,
});
const targetOf = (isTerminal: boolean, name: string) =>
    logDestinations(settings(isTerminal)).targets.find((target) => "target" in target && target.target.endsWith(name));

describe("logDestinations", () => {
    it("Should write JSON lines to a pipe or a file", () => {
        const target = targetOf(PIPE, "pino/file");

        expect(target && "options" in target ? target.options : undefined).toEqual({ destination: STDOUT });
    });

    it("Should write readable lines to a terminal", () => {
        const target = targetOf(TERMINAL, TERMINAL_TARGET);

        expect(target && "options" in target ? target.options : undefined).toMatchObject({ destination: STDOUT });
    });

    it("Should rotate the log file daily in the logs folder", () => {
        const target = targetOf(PIPE, "pino-roll");

        expect(target && "options" in target ? target.options : undefined).toMatchObject({
            file: `${DIRECTORY}/bot`,
            frequency: "daily",
            mkdir: true,
        });
    });

    it("Should keep the log files for the retention days, counting today's and those of earlier runs", () => {
        const target = targetOf(PIPE, "pino-roll");

        expect(target && "options" in target ? target.options : undefined).toMatchObject({
            limit: { count: RETENTION_DAYS, removeOtherLogFiles: true },
        });
    });

    it("Should write JSON to the log file when stdout is a terminal too", () => {
        const target = targetOf(TERMINAL, "pino-roll");

        expect(target).toBeDefined();
    });

    it("Should give every destination the configured level", () => {
        const { targets } = logDestinations(settings(PIPE));

        expect(targets.map((target) => target.level)).toEqual([LEVEL, LEVEL]);
    });
});
