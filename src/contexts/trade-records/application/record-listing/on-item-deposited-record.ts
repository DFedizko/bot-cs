import { ItemDepositedEvent } from "@/contexts/shared-kernel/events/item-deposited.event";
import { RecordFactListener } from "../record-fact.listener";
import { RecordListingCommand } from "./record-listing.command";

export class OnItemDepositedRecord extends RecordFactListener<ItemDepositedEvent> {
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
            at,
        });
    }

    protected reportedAtOf({ payload }: ItemDepositedEvent): number | null {
        return payload.reportedAt;
    }
}
