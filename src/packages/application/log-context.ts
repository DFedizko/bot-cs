import type { LogFields } from "./logger";

export interface LogContext {
    run<T>(fields: LogFields, work: () => T): T;
    restore<T>(fields: LogFields, work: () => T): T;
    fields(): LogFields;
}
