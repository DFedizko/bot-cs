import type { Logger as Pino } from "pino";
import type { LogFields, Logger } from "@/packages/application/logger";

export class LoggerPinoAdapter implements Logger {
    constructor(private readonly pino: Pino) {}

    debug(event: string, fields?: LogFields): void {
        this.pino.debug({ event, ...fields });
    }

    info(event: string, fields?: LogFields): void {
        this.pino.info({ event, ...fields });
    }

    warn(event: string, fields?: LogFields, error?: unknown): void {
        this.pino.warn({ event, ...fields, err: error });
    }

    error(event: string, fields?: LogFields, error?: unknown): void {
        this.pino.error({ event, ...fields, err: error });
    }

    flush(): Promise<void> {
        return new Promise((resolve) => this.pino.flush(() => resolve()));
    }

    child(fields: LogFields): Logger {
        return new LoggerPinoAdapter(this.pino.child(fields));
    }
}
