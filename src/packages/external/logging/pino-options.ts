import pino, { type LoggerOptions } from "pino";
import type { LogContext } from "@/packages/application/log-context";
import { LOG_REDACTION } from "./log-redaction";

export type PinoOptionsInput = { level: string; context: LogContext };

const SERVICE_NAME = "bot-cs";

export const pinoOptions = ({ level, context }: PinoOptionsInput): LoggerOptions => ({
    level,
    base: { service: SERVICE_NAME },
    timestamp: pino.stdTimeFunctions.isoTime,
    serializers: { err: pino.stdSerializers.errWithCause },
    mixin: (_fields, level) => ({ ...context.fields(), severity: pino.levels.labels[level] }),
    redact: LOG_REDACTION,
});
