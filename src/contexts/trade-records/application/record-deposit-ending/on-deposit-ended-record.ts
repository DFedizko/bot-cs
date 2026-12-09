import { DepositEndedEvent } from "@/contexts/shared-kernel/events/deposit-ended.event";
import { RecordFactListener } from "../record-fact.listener";
import { RecordDepositEndingCommand } from "./record-deposit-ending.command";

export class OnDepositEndedRecord extends RecordFactListener<DepositEndedEvent> {
    subscribedTo(): string {
        return DepositEndedEvent.EVENT_NAME;
    }

    protected toCommand({ payload }: DepositEndedEvent, at: number): RecordDepositEndingCommand {
        return new RecordDepositEndingCommand({ depositId: payload.depositId, ending: payload.ending, at });
    }

    protected reportedAtOf({ payload }: DepositEndedEvent): number | null {
        return payload.reportedAt;
    }
}
