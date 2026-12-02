import type { Logger } from "@/packages/application/logger";

export class LoggerConsoleAdapter implements Logger {
    log(message: string): void {
        console.log(message);
    }

    debug(message: string): void {
        console.debug(message);
    }

    error(message: string): void {
        console.error(message);
    }
}
