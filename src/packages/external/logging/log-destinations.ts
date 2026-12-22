import { join } from "node:path";
import type { TransportMultiOptions, TransportTargetOptions } from "pino";

export type LogSettings = {
    isTerminal: boolean;
    level: string;
    directory: string;
    retentionDays: number;
};

const STDOUT = 1;
const LOG_FILE_NAME = "bot";
const LOG_FILE_EXTENSION = ".log";
const DAILY = "daily";
const DATE_FORMAT = "yyyy-MM-dd";
const TERMINAL_TRANSPORT = join(import.meta.dir, "terminal-log.transport.ts");

export const logDestinations = (settings: LogSettings): TransportMultiOptions => ({
    targets: [stdoutTarget(settings), rotatedFileTarget(settings)],
});

const stdoutTarget = ({ isTerminal, level }: LogSettings): TransportTargetOptions =>
    isTerminal
        ? { target: TERMINAL_TRANSPORT, level, options: { destination: STDOUT } }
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
