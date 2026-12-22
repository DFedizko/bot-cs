import { existsSync } from "node:fs";
import { logDestinations, type LogSettings } from "@/packages/external/logging/log-destinations";

const DIRECTORY = "logs";
const RETENTION_DAYS = 14;
const LEVEL = "debug";
const STDOUT = 1;
const JSON_TARGET = "pino/file";
const FILE_TARGET = "pino-roll";
const READABLE_TARGET = "readable-log.transport.ts";
const settings = (overrides: Partial<LogSettings> = {}): LogSettings => ({
    level: LEVEL,
    directory: DIRECTORY,
    retentionDays: RETENTION_DAYS,
    isTerminal: false,
    colors: true,
    ...overrides,
});
const targetOf = (name: string, overrides?: Partial<LogSettings>) =>
    logDestinations(settings(overrides)).targets.find((target) => "target" in target && target.target.endsWith(name));
const optionsOf = (name: string, overrides?: Partial<LogSettings>) => {
    const target = targetOf(name, overrides);
    return target && "options" in target ? target.options : undefined;
};

describe("logDestinations", () => {
    describe("Stdout", () => {
        it("Should write JSON lines to a pipe or a file", () => {
            const options = optionsOf(JSON_TARGET, { isTerminal: false });

            expect(options).toEqual({ destination: STDOUT });
        });

        it("Should write readable lines to a terminal", () => {
            const options = optionsOf(READABLE_TARGET, { isTerminal: true });

            expect(options).toEqual({ destination: STDOUT, colors: true });
        });

        it("Should write readable lines without color when colors are off", () => {
            const options = optionsOf(READABLE_TARGET, { isTerminal: true, colors: false });

            expect(options).toEqual({ destination: STDOUT, colors: false });
        });

        it("Should write JSON lines to a terminal when JSON is forced", () => {
            const { targets } = logDestinations(settings({ isTerminal: true, format: "json" }));

            expect(targets.map((target) => "target" in target && target.target)).toEqual([JSON_TARGET, FILE_TARGET]);
        });

        it("Should write readable lines to a pipe when they are forced", () => {
            const target = targetOf(READABLE_TARGET, { isTerminal: false, format: "pretty" });

            expect(target).toBeDefined();
        });

        it("Should point to a transport module that exists", () => {
            const target = targetOf(READABLE_TARGET, { isTerminal: true });

            expect(existsSync(target && "target" in target ? target.target : "")).toBe(true);
        });
    });

    it("Should rotate the log file daily in the logs folder", () => {
        const options = optionsOf(FILE_TARGET);

        expect(options).toMatchObject({
            file: `${DIRECTORY}/bot`,
            frequency: "daily",
            mkdir: true,
        });
    });

    it("Should keep the log files for the retention days, counting today's and those of earlier runs", () => {
        const options = optionsOf(FILE_TARGET);

        expect(options).toMatchObject({
            limit: { count: RETENTION_DAYS, removeOtherLogFiles: true },
        });
    });

    it("Should write the same log file whatever stdout shows", () => {
        const file = targetOf(FILE_TARGET, { isTerminal: true });

        expect(file).toEqual(targetOf(FILE_TARGET, { isTerminal: false }));
    });

    it("Should give every destination the configured level", () => {
        const { targets } = logDestinations(settings());

        expect(targets.map((target) => target.level)).toEqual([LEVEL, LEVEL]);
    });
});
