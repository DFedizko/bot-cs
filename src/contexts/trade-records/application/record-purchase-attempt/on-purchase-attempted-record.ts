import { PurchaseAttemptedEvent } from "@/contexts/shared-kernel/events/purchase-attempted.event";
import { DeferredCommandListener } from "@/packages/application/deferred-command.listener";
import { RecordPurchaseAttemptCommand } from "./record-purchase-attempt.command";

export class OnPurchaseAttemptedRecord extends DeferredCommandListener<PurchaseAttemptedEvent> {
    subscribedTo(): string {
        return PurchaseAttemptedEvent.EVENT_NAME;
    }

    protected toCommand({ payload }: PurchaseAttemptedEvent, at: number): RecordPurchaseAttemptCommand {
        const { accountId, depositId, bidCents } = payload;
        return new RecordPurchaseAttemptCommand({ accountId, depositId, bidCents, at });
    }

    protected happenedAtOf(): number | null {
        return null;
    }
}
