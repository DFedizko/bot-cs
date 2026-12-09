import { DepositCreditedEvent } from "@/contexts/shared-kernel/events/deposit-credited.event";
import { RecordFactListener } from "../record-fact.listener";
import { RecordCreditCommand } from "./record-credit.command";

export class OnDepositCreditedRecord extends RecordFactListener<DepositCreditedEvent> {
    subscribedTo(): string {
        return DepositCreditedEvent.EVENT_NAME;
    }

    protected toCommand({ payload }: DepositCreditedEvent, at: number): RecordCreditCommand {
        return new RecordCreditCommand({ depositId: payload.depositId, creditedCents: payload.coinValue, at });
    }

    protected reportedAtOf({ payload }: DepositCreditedEvent): number | null {
        return payload.reportedAt;
    }
}
