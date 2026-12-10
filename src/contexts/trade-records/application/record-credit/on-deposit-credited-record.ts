import { DepositCreditedEvent } from "@/contexts/shared-kernel/events/deposit-credited.event";
import { DeferredCommandListener } from "@/packages/application/deferred-command.listener";
import { RecordCreditCommand } from "./record-credit.command";

export class OnDepositCreditedRecord extends DeferredCommandListener<DepositCreditedEvent> {
    subscribedTo(): string {
        return DepositCreditedEvent.EVENT_NAME;
    }

    protected toCommand({ payload }: DepositCreditedEvent, at: number): RecordCreditCommand {
        return new RecordCreditCommand({ depositId: payload.depositId, creditedCents: payload.coinValue, at });
    }

    protected happenedAtOf({ payload }: DepositCreditedEvent): number | null {
        return payload.reportedAt;
    }
}
