import { ItemDepositedEvent } from "@/contexts/shared-kernel/events/item-deposited.event";
import { DeferredCommandListener } from "@/packages/application/deferred-command.listener";
import { RecordListingCommand } from "./record-listing.command";

export class OnItemDepositedRecord extends DeferredCommandListener<ItemDepositedEvent> {
    subscribedTo(): string {
        return ItemDepositedEvent.EVENT_NAME;
    }

    protected toCommand({ payload }: ItemDepositedEvent, at: number): RecordListingCommand {
        return new RecordListingCommand({
            accountId: payload.accountId,
            depositId: payload.depositId,
            assetId: payload.assetId,
            marketHashName: payload.marketHashName,
            listedCents: payload.priceCents,
            listedReferenceCents: payload.recommendedCents,
            at,
        });
    }

    protected happenedAtOf({ payload }: ItemDepositedEvent): number | null {
        return payload.reportedAt;
    }
}
