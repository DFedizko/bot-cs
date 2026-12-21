import pino, { type LoggerOptions } from "pino";
import type { LogContext } from "@/packages/application/log-context";
import { LOG_REDACTION } from "./log-redaction";

export type PinoOptionsInput = { level: string; context: LogContext };

const SERVICE_NAME = "bot-cs";

export const pinoOptions = ({ level, context }: PinoOptionsInput): LoggerOptions => ({
    level,
    base: { service: SERVICE_NAME },
    timestamp: pino.stdTimeFunctions.isoTime,
    formatters: { level: (label) => ({ level: label }) },
    serializers: { err: pino.stdSerializers.errWithCause },
    mixin: () => ({ ...context.fields() }),
    redact: LOG_REDACTION,
});
