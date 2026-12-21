import type { Command } from "@/packages/building-blocks/command";
import type { CommandBus } from "@/packages/application/command-bus";
import type { Logger } from "@/packages/application/logger";
import { PACKAGES_LOG_EVENTS } from "@/packages/application/log-events";
import { BaseError } from "@/packages/building-blocks/base-error";
import type { CommandDispatcher, DispatchContext } from "./command-dispatcher";

export class CommandDispatcherErrorBoundary implements CommandDispatcher {
    constructor(
        private readonly commandBus: CommandBus,
        private readonly logger: Logger,
    ) {}

    async dispatch(command: Command, context: DispatchContext): Promise<void> {
        try {
            await this.commandBus.dispatch(command);
        } catch (error: unknown) {
            this.logFailure(command, context, error);
        }
    }

    private logFailure(command: Command, context: DispatchContext, error: unknown): void {
        const fields = { command: command.name, ...context };
        if (error instanceof BaseError) return this.logger.warn(PACKAGES_LOG_EVENTS.COMMAND_FAILED, fields, error);
        this.logger.error(PACKAGES_LOG_EVENTS.COMMAND_FAILED, fields, error);
    }
}
