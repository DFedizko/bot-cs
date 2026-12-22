import type { EventListener } from "@/packages/application/event-listener";
import type { CommandBus } from "@/packages/application/command-bus";
import { DepositCreditedEvent } from "@/contexts/shared-kernel/events/deposit-credited.event";
import { ResynchronizeAccountCommand } from "./resynchronize-account.command";

export class OnDepositCreditedSynchronizeAccount implements EventListener<DepositCreditedEvent> {
    constructor(private readonly commandBus: CommandBus) {}

    subscribedTo(): string {
        return DepositCreditedEvent.EVENT_NAME;
    }

    async on(event: DepositCreditedEvent): Promise<void> {
        await this.commandBus.dispatch(new ResynchronizeAccountCommand(event.payload.accountId));
    }
}
