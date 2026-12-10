import type { Command } from "../building-blocks/command";
import type { CommandHandler } from "../building-blocks/command-handler";
import { ConcurrencyConflictError } from "../error/concurrency-conflict.error";
import type { CommandBus } from "./command-bus";

export class RetryOnConflictCommandBus implements CommandBus {
    private static readonly FIRST_ATTEMPT = 1;

    constructor(
        private readonly inner: CommandBus,
        private readonly maxAttempts: number,
    ) {}

    register(commandHandler: CommandHandler<Command>): void {
        this.inner.register(commandHandler);
    }

    async dispatch(command: Command, attempt = RetryOnConflictCommandBus.FIRST_ATTEMPT): Promise<void> {
        try {
            await this.inner.dispatch(command);
        } catch (error: unknown) {
            if (!this.mayRetry(error, attempt)) throw error;
            await this.dispatch(command, attempt + 1);
        }
    }

    private mayRetry(error: unknown, attempt: number): boolean {
        return error instanceof ConcurrencyConflictError && attempt < this.maxAttempts;
    }
}
