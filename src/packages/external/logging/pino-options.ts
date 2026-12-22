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

type SerializedError = { responded?: unknown; httpStatus?: unknown; cause?: unknown };

const withoutUnansweredStatus = (serialized: unknown): unknown => {
    if (typeof serialized !== "object" || serialized === null) return serialized;
    const { httpStatus, cause, ...rest } = serialized as SerializedError;
    const keepsStatus = httpStatus !== undefined && (serialized as SerializedError).responded !== false;
    return {
        ...rest,
        ...(keepsStatus && { httpStatus }),
        ...(cause !== undefined && { cause: withoutUnansweredStatus(cause) }),
    };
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
    serializers: {
        err: (error: Error) => redactor.redact(withoutUnansweredStatus(pino.stdSerializers.errWithCause(error))),
    },
    formatters: { log: redactLeavingErrToSerializer },
    hooks: {
        logMethod(args, method) {
            method.apply(this, withRedactedMessage(args) as typeof args);
        },
    },
    mixin: (_fields, level) => ({ ...context.fields(), severity: pino.levels.labels[level] }),
});
