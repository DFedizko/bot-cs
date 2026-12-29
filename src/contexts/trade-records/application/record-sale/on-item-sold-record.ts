import { ItemSoldEvent } from "@/contexts/shared-kernel/events/item-sold.event";
import { DeferredCommandListener } from "@/packages/application/deferred-command.listener";
import { RecordSaleCommand } from "./record-sale.command";

export class OnItemSoldRecord extends DeferredCommandListener<ItemSoldEvent> {
    subscribedTo(): string {
        return ItemSoldEvent.EVENT_NAME;
    }

    protected toCommand({ payload }: ItemSoldEvent, at: number): RecordSaleCommand {
        return new RecordSaleCommand({
            depositId: payload.depositId,
            saleCents: payload.coinValue ?? null,
            saleReferenceCents: payload.recommendedCents,
            at,
        });
    }

    protected happenedAtOf({ payload }: ItemSoldEvent): number | null {
        return payload.reportedAt;
    }
}
