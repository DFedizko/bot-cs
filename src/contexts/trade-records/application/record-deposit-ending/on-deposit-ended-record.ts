import { DepositEndedEvent } from "@/contexts/shared-kernel/events/deposit-ended.event";
import { DeferredCommandListener } from "@/packages/application/deferred-command.listener";
import { RecordDepositEndingCommand } from "./record-deposit-ending.command";

export class OnDepositEndedRecord extends DeferredCommandListener<DepositEndedEvent> {
    subscribedTo(): string {
        return DepositEndedEvent.EVENT_NAME;
    }

    protected toCommand({ payload }: DepositEndedEvent, at: number): RecordDepositEndingCommand {
        return new RecordDepositEndingCommand({ depositId: payload.depositId, ending: payload.ending, at });
    }

    protected happenedAtOf({ payload }: DepositEndedEvent): number | null {
        return payload.reportedAt;
    }
}
