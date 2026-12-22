import { join } from "node:path";
import type { TransportMultiOptions, TransportTargetOptions } from "pino";

export type LogSettings = {
    format?: AppEnv["LOG_FORMAT"];
    isTerminal: boolean;
    colors: boolean;
    level: string;
    directory: string;
    retentionDays: number;
};

const STDOUT = 1;
const READABLE_FORMAT = "pretty";
const LOG_FILE_NAME = "bot";
const LOG_FILE_EXTENSION = ".log";
const DAILY = "daily";
const DATE_FORMAT = "yyyy-MM-dd";
const READABLE_TRANSPORT = join(import.meta.dir, "readable", "readable-log.transport.ts");

export const logDestinations = (settings: LogSettings): TransportMultiOptions => ({
    targets: [stdoutTarget(settings), rotatedFileTarget(settings)],
});

const stdoutTarget = ({ level, colors, ...settings }: LogSettings): TransportTargetOptions =>
    isReadable(settings)
        ? { target: READABLE_TRANSPORT, level, options: { destination: STDOUT, colors } }
        : { target: "pino/file", level, options: { destination: STDOUT } };

const isReadable = ({ format, isTerminal }: Pick<LogSettings, "format" | "isTerminal">): boolean =>
    format === undefined ? isTerminal : format === READABLE_FORMAT;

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
