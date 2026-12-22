import pino, { type LoggerOptions } from "pino";
import type { LogContext } from "@/packages/application/log-context";
import { LogRedactor } from "./log-redaction";

export type PinoOptionsInput = { level: string; context: LogContext };

const SERVICE_NAME = "bot-cs";
const redactor = new LogRedactor();

const redactLeavingErrToSerializer = ({ err, ...fields }: Record<string, unknown>): Record<string, unknown> => {
    const redacted = redactor.redact(fields) as Record<string, unknown>;
    return err === undefined ? redacted : { ...redacted, err };
};

export const pinoOptions = ({ level, context }: PinoOptionsInput): LoggerOptions => ({
    level,
    base: { service: SERVICE_NAME },
    timestamp: pino.stdTimeFunctions.isoTime,
    serializers: { err: (error: Error) => redactor.redact(pino.stdSerializers.errWithCause(error)) },
    formatters: { log: redactLeavingErrToSerializer },
    mixin: (_fields, level) => ({ ...context.fields(), severity: pino.levels.labels[level] }),
});
