import type { Command } from "@/packages/building-blocks/command";
import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { ConcurrencyConflictError } from "@/packages/error/concurrency-conflict.error";
import type { CommandBus } from "@/packages/application/command-bus";

export class RetryOnConflictCommandBus implements CommandBus {
    private static readonly FIRST_ATTEMPT = 1;

    constructor(
        private readonly inner: CommandBus,
        private readonly maxAttempts: number,
    ) {}

    register(commandHandler: CommandHandler<Command>): void {
        this.inner.register(commandHandler);
    }

    dispatch(command: Command): Promise<void> {
        return this.dispatchAttempt(command, RetryOnConflictCommandBus.FIRST_ATTEMPT);
    }

    private async dispatchAttempt(command: Command, attempt: number): Promise<void> {
        try {
            await this.inner.dispatch(command);
        } catch (error: unknown) {
            if (!this.mayRetry(error, attempt)) throw error;
            await this.dispatchAttempt(command, attempt + 1);
        }
    }

    private mayRetry(error: unknown, attempt: number): boolean {
        return error instanceof ConcurrencyConflictError && attempt < this.maxAttempts;
    }
}
