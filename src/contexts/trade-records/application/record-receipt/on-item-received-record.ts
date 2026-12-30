import { ItemReceivedEvent } from "@/contexts/shared-kernel/events/item-received.event";
import { DeferredCommandListener } from "@/packages/application/deferred-command.listener";
import { RecordReceiptCommand } from "./record-receipt.command";

export class OnItemReceivedRecord extends DeferredCommandListener<ItemReceivedEvent> {
    subscribedTo(): string {
        return ItemReceivedEvent.EVENT_NAME;
    }

    protected toCommand({ payload }: ItemReceivedEvent, at: number): RecordReceiptCommand {
        return new RecordReceiptCommand({
            purchaseId: payload.purchaseId,
            tradeLockEndsAt: payload.tradeLockEndsAt,
            steamOfferId: payload.steamOfferId,
            at,
        });
    }

    protected happenedAtOf(): number | null {
        return DeferredCommandListener.WHEN_PUBLISHED;
    }
}
