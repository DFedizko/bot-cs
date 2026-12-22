import pino from "pino";
import { LoggerPinoAdapter } from "@/packages/external/logging/logger.pino-adapter";
import { pinoOptions } from "@/packages/external/logging/pino-options";
import type { LogContext } from "@/packages/application/log-context";
import { LogContextAlsAdapter } from "@/packages/external/logging/log-context.als-adapter";

type PinoLinesOptions = { level?: AppEnv["LOG_LEVEL"]; context?: LogContext };
type Line = Record<string, unknown>;

const TEST_LEVEL = "debug";

export const pinoLines = ({ level = TEST_LEVEL, context = new LogContextAlsAdapter() }: PinoLinesOptions = {}) => {
    const written: string[] = [];
    const destination = { write: (line: string) => written.push(line) };
    const logger = new LoggerPinoAdapter(pino(pinoOptions({ level, context }), destination));
    return { logger, lines: (): Line[] => written.map((line) => JSON.parse(line) as Line) };
};
