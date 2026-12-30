import { TradeLockEndedEvent } from "@/contexts/shared-kernel/events/trade-lock-ended.event";
import type { CommandBus } from "@/packages/application/command-bus";
import type { EventListener } from "@/packages/application/event-listener";
import { InspectItemCommand } from "./inspect-item.command";

export class OnTradeLockEndedInspect implements EventListener<TradeLockEndedEvent> {
    constructor(private readonly commandBus: CommandBus) {}

    subscribedTo(): string {
        return TradeLockEndedEvent.EVENT_NAME;
    }

    on({ payload }: TradeLockEndedEvent): Promise<void> {
        return this.commandBus.dispatch(new InspectItemCommand(payload));
    }
}
