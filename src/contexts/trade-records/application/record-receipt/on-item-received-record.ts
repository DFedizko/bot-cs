import { ItemReceivedEvent } from "@/contexts/shared-kernel/events/item-received.event";
import { RecordFactListener } from "../record-fact.listener";
import { RecordReceiptCommand } from "./record-receipt.command";

export class OnItemReceivedRecord extends RecordFactListener<ItemReceivedEvent> {
    subscribedTo(): string {
        return ItemReceivedEvent.EVENT_NAME;
    }

    protected toCommand({ payload }: ItemReceivedEvent, at: number): RecordReceiptCommand {
        return new RecordReceiptCommand({
            purchaseId: payload.purchaseId,
            tradeLockEndsAt: payload.tradeLockEndsAt,
            at,
        });
    }

    protected reportedAtOf(): number | null {
        return RecordFactListener.SEEN_BY_THE_BOT;
    }
}
