import { AsyncLocalStorage } from "node:async_hooks";
import { randomUUID } from "node:crypto";
import type { LogContext } from "@/packages/application/log-context";
import type { LogFields } from "@/packages/application/logger";

const NO_FIELDS: LogFields = Object.freeze({});
const UUID_SEPARATOR = /-/g;
const SPAN_ID_LENGTH = 16;

export class LogContextAlsAdapter implements LogContext {
    private readonly storage = new AsyncLocalStorage<LogFields>();

    run<T>(fields: LogFields, work: () => T): T {
        return this.storage.run(this.nestUnder(this.fields(), fields), work);
    }

    restore<T>(fields: LogFields, work: () => T): T {
        return this.storage.run(fields, work);
    }

    fields(): LogFields {
        return this.storage.getStore() ?? NO_FIELDS;
    }

    private nestUnder(parent: LogFields, fields: LogFields): LogFields {
        return {
            ...parent,
            ...fields,
            traceId: parent.traceId ?? this.newTraceId(),
            spanId: this.newTraceId().slice(0, SPAN_ID_LENGTH),
            parentSpanId: parent.spanId,
        };
    }

    private newTraceId(): string {
        return randomUUID().replace(UUID_SEPARATOR, "");
    }
}
