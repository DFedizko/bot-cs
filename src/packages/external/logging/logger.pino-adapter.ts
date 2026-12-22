import type { Logger as Pino } from "pino";
import type { LogFields, Logger } from "@/packages/application/logger";

const NO_BINDINGS: LogFields = {};

export class LoggerPinoAdapter implements Logger {
    constructor(
        private readonly pino: Pino,
        private readonly bindings: LogFields = NO_BINDINGS,
    ) {}

    debug(event: string, fields?: LogFields): void {
        this.pino.debug({ ...this.bindings, event, ...fields });
    }

    info(event: string, fields?: LogFields): void {
        this.pino.info({ ...this.bindings, event, ...fields });
    }

    warn(event: string, fields?: LogFields, error?: unknown): void {
        this.pino.warn({ ...this.bindings, event, ...fields, err: error });
    }

    error(event: string, fields?: LogFields, error?: unknown): void {
        this.pino.error({ ...this.bindings, event, ...fields, err: error });
    }

    flush(): Promise<void> {
        return new Promise((resolve) => this.pino.flush(() => resolve()));
    }

    child(fields: LogFields): Logger {
        return new LoggerPinoAdapter(this.pino, { ...this.bindings, ...fields });
    }
}
