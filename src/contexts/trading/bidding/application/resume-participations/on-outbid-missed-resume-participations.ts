import type { CommandBus } from "@/packages/application/command-bus";
import type { EventListener } from "@/packages/application/event-listener";
import { OutbidMissedEvent } from "../synchronize-account/outbid-missed.event";
import { ResumeParticipationsCommand } from "./resume-participations.command";

export class OnOutbidMissedResumeParticipations implements EventListener<OutbidMissedEvent> {
    constructor(private readonly commandBus: CommandBus) {}

    subscribedTo(): string {
        return OutbidMissedEvent.EVENT_NAME;
    }

    async on({ payload }: OutbidMissedEvent): Promise<void> {
        await this.commandBus.dispatch(new ResumeParticipationsCommand(payload.accountId));
    }
}
