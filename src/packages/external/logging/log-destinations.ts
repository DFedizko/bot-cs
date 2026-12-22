import { join } from "node:path";
import type { TransportMultiOptions, TransportTargetOptions } from "pino";

export type LogSettings = {
    nodeEnv: AppEnv["NODE_ENV"];
    level: string;
    directory: string;
    retentionDays: number;
};

const STDOUT = 1;
const LOG_FILE_NAME = "bot";
const LOG_FILE_EXTENSION = ".log";
const DAILY = "daily";
const DATE_FORMAT = "yyyy-MM-dd";
const PRETTY_ENV = "development";

export const logDestinations = (settings: LogSettings): TransportMultiOptions => ({
    targets: [stdoutTarget(settings), rotatedFileTarget(settings)],
});

const stdoutTarget = ({ nodeEnv, level }: LogSettings): TransportTargetOptions =>
    nodeEnv === PRETTY_ENV
        ? { target: "pino-pretty", level, options: { destination: STDOUT, colorize: true } }
        : { target: "pino/file", level, options: { destination: STDOUT } };

const rotatedFileTarget = ({ level, directory, retentionDays }: LogSettings): TransportTargetOptions => ({
    target: "pino-roll",
    level,
    options: {
        file: join(directory, LOG_FILE_NAME),
        extension: LOG_FILE_EXTENSION,
        frequency: DAILY,
        dateFormat: DATE_FORMAT,
        mkdir: true,
        limit: { count: retentionDays, removeOtherLogFiles: true },
    },
});
