import type { Logger } from "@/packages/application/logger";
import { PACKAGES_LOG_EVENTS } from "@/packages/application/log-events";
import type { ProcessEvents } from "./process-events";
import type { UnhandledErrorTrap } from "./unhandled-error-trap";

export class UnhandledErrorTrapLoggingAdapter implements UnhandledErrorTrap {
    constructor(
        private readonly events: ProcessEvents,
        private readonly logger: Logger,
    ) {}

    install(): void {
        this.events.on("unhandledRejection", (reason) => this.logRejection(reason));
    }

    private logRejection(reason: unknown): void {
        this.logger.error(PACKAGES_LOG_EVENTS.UNHANDLED_REJECTION, {}, reason);
    }
}
