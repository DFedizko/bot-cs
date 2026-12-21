export type LogFields = Readonly<Record<string, unknown>>;

export interface Logger {
    debug(event: string, fields?: LogFields): void;
    info(event: string, fields?: LogFields): void;
    warn(event: string, fields?: LogFields, error?: unknown): void;
    error(event: string, fields?: LogFields, error?: unknown): void;
    child(fields: LogFields): Logger;
    log(message: string): void;
}
