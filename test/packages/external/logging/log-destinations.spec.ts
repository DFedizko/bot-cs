import { logDestinations } from "@/packages/external/logging/log-destinations";

const DIRECTORY = "logs";
const RETENTION_DAYS = 14;
const LEVEL = "debug";
const STDOUT = 1;
const settings = (nodeEnv: AppEnv["NODE_ENV"]) => ({
    nodeEnv,
    level: LEVEL,
    directory: DIRECTORY,
    retentionDays: RETENTION_DAYS,
});
const targetOf = (nodeEnv: AppEnv["NODE_ENV"], name: string) =>
    logDestinations(settings(nodeEnv)).targets.find((target) => "target" in target && target.target === name);

describe("logDestinations", () => {
    it("Should write JSON lines to stdout in production", () => {
        const target = targetOf("production", "pino/file");

        expect(target && "options" in target ? target.options : undefined).toEqual({ destination: STDOUT });
    });

    it("Should pretty-print stdout in development", () => {
        const target = targetOf("development", "pino-pretty");

        expect(target && "options" in target ? target.options : undefined).toMatchObject({ destination: STDOUT });
    });

    it("Should rotate the log file daily in the logs folder", () => {
        const target = targetOf("production", "pino-roll");

        expect(target && "options" in target ? target.options : undefined).toMatchObject({
            file: `${DIRECTORY}/bot`,
            frequency: "daily",
            mkdir: true,
        });
    });

    it("Should keep the log files for the retention days, counting today's and those of earlier runs", () => {
        const target = targetOf("production", "pino-roll");

        expect(target && "options" in target ? target.options : undefined).toMatchObject({
            limit: { count: RETENTION_DAYS, removeOtherLogFiles: true },
        });
    });

    it("Should write JSON to the log file in development too", () => {
        const target = targetOf("development", "pino-roll");

        expect(target).toBeDefined();
    });

    it("Should give every destination the configured level", () => {
        const { targets } = logDestinations(settings("production"));

        expect(targets.map((target) => target.level)).toEqual([LEVEL, LEVEL]);
    });
});
