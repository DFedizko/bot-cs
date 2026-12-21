import type { CommandBus } from "@/packages/application/command-bus";
import type { LogContext } from "@/packages/application/log-context";
import type { LogFields } from "@/packages/application/logger";
import type { Command } from "@/packages/building-blocks/command";
import type { CommandHandler } from "@/packages/building-blocks/command-handler";

export type LogCorrelation = Readonly<Record<string, string>>;

export class CommandBusLogContextDecorator implements CommandBus {
    constructor(
        private readonly commandBus: CommandBus,
        private readonly context: LogContext,
        private readonly correlation: LogCorrelation,
    ) {}

    register(commandHandler: CommandHandler<Command>): void {
        this.commandBus.register(commandHandler);
    }

    dispatch(command: Command): Promise<void> {
        return this.context.run(this.correlate(command), () => this.commandBus.dispatch(command));
    }

    private correlate(command: Command): LogFields {
        const values = command as unknown as Record<string, unknown>;
        const fields: Record<string, unknown> = { command: command.name };
        Object.entries(this.correlation).forEach(([property, field]) => {
            if (values[property] !== undefined) fields[field] = values[property];
        });
        return fields;
    }
}
