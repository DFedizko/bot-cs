import { PurchaseAttemptedEvent } from "@/contexts/shared-kernel/events/purchase-attempted.event";
import { DeferredCommandListener } from "@/packages/application/deferred-command.listener";
import { RecordPurchaseAttemptCommand } from "./record-purchase-attempt.command";

export class OnPurchaseAttemptedRecord extends DeferredCommandListener<PurchaseAttemptedEvent> {
    subscribedTo(): string {
        return PurchaseAttemptedEvent.EVENT_NAME;
    }

    protected toCommand({ payload }: PurchaseAttemptedEvent, at: number): RecordPurchaseAttemptCommand {
        return new RecordPurchaseAttemptCommand({ accountId: payload.accountId, depositId: payload.depositId, at });
    }

    protected happenedAtOf(): number | null {
        return null;
    }
}
