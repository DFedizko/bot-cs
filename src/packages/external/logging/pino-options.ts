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

const withRedactedMessage = (args: readonly unknown[]): unknown[] => {
    const [fields, message] = args;
    const err = (fields as { err?: unknown } | undefined)?.err;
    if (message !== undefined || !(err instanceof Error)) return [...args];
    return [fields, redactor.redact(err.message)];
};

export const pinoOptions = ({ level, context }: PinoOptionsInput): LoggerOptions => ({
    level,
    base: { service: SERVICE_NAME },
    timestamp: pino.stdTimeFunctions.isoTime,
    serializers: { err: (error: Error) => redactor.redact(pino.stdSerializers.errWithCause(error)) },
    formatters: { log: redactLeavingErrToSerializer },
    hooks: {
        logMethod(args, method) {
            method.apply(this, withRedactedMessage(args) as typeof args);
        },
    },
    mixin: (_fields, level) => ({ ...context.fields(), severity: pino.levels.labels[level] }),
});
