import type { LogContext } from "@/packages/application/log-context";
import type { LogFields, Logger } from "@/packages/application/logger";

export type LogLevel = "debug" | "info" | "warn" | "error";

export type LogEntry = {
    level: LogLevel;
    event: string;
    fields: LogFields;
    error?: unknown;
};

const NO_FIELDS: LogFields = {};
const NO_CONTEXT: LogContext = {
    run: (_fields, work) => work(),
    restore: (_fields, work) => work(),
    fields: () => NO_FIELDS,
};

export class LoggerInMemory implements Logger {
    constructor(
        private readonly context: LogContext = NO_CONTEXT,
        private readonly bindings: LogFields = NO_FIELDS,
        readonly entries: LogEntry[] = [],
    ) {}

    debug(event: string, fields?: LogFields): void {
        this.record("debug", event, fields);
    }

    info(event: string, fields?: LogFields): void {
        this.record("info", event, fields);
    }

    warn(event: string, fields?: LogFields, error?: unknown): void {
        this.record("warn", event, fields, error);
    }

    error(event: string, fields?: LogFields, error?: unknown): void {
        this.record("error", event, fields, error);
    }

    async flush(): Promise<void> {}

    child(fields: LogFields): Logger {
        return new LoggerInMemory(this.context, { ...this.bindings, ...fields }, this.entries);
    }

    entriesOf(event: string): LogEntry[] {
        return this.entries.filter((entry) => entry.event === event);
    }

    private record(level: LogLevel, event: string, fields?: LogFields, error?: unknown): void {
        const merged = { ...this.context.fields(), ...this.bindings, ...fields };
        this.entries.push({ level, event, fields: merged, ...(error !== undefined && { error }) });
    }
}
