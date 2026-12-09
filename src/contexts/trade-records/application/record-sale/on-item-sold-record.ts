import { ItemSoldEvent } from "@/contexts/shared-kernel/events/item-sold.event";
import { RecordFactListener } from "../record-fact.listener";
import { RecordSaleCommand } from "./record-sale.command";

export class OnItemSoldRecord extends RecordFactListener<ItemSoldEvent> {
    subscribedTo(): string {
        return ItemSoldEvent.EVENT_NAME;
    }

    protected toCommand({ payload }: ItemSoldEvent, at: number): RecordSaleCommand {
        return new RecordSaleCommand({ depositId: payload.depositId, saleCents: payload.coinValue ?? null, at });
    }

    protected reportedAtOf(): number | null {
        return RecordFactListener.SEEN_BY_THE_BOT;
    }
}
