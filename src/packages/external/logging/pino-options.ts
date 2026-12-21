import pino, { type LoggerOptions } from "pino";
import type { LogContext } from "@/packages/application/log-context";
import { LogRedactor } from "./log-redaction";

export type PinoOptionsInput = { level: string; context: LogContext };

const SERVICE_NAME = "bot-cs";
const SERIALIZED_ERROR = Object.getPrototypeOf(pino.stdSerializers.errWithCause(new Error())) as object;
const redactor = new LogRedactor([SERIALIZED_ERROR]);

export const pinoOptions = ({ level, context }: PinoOptionsInput): LoggerOptions => ({
    level,
    base: { service: SERVICE_NAME },
    timestamp: pino.stdTimeFunctions.isoTime,
    serializers: { err: (error: Error) => redactor.redact(pino.stdSerializers.errWithCause(error)) },
    formatters: { log: (fields) => redactor.redact(fields) as Record<string, unknown> },
    mixin: (_fields, level) => ({ ...context.fields(), severity: pino.levels.labels[level] }),
});
