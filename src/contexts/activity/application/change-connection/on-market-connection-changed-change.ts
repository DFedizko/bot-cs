import { MarketConnectionChangedEvent } from "@/contexts/shared-kernel/events/market-connection-changed.event";
import { ActivityListener } from "../activity.listener";
import { ChangeConnectionCommand } from "./change-connection.command";

export class OnMarketConnectionChangedChange extends ActivityListener<MarketConnectionChangedEvent> {
    subscribedTo(): string {
        return MarketConnectionChangedEvent.EVENT_NAME;
    }

    protected toCommand({ eventId: factKey, payload }: MarketConnectionChangedEvent): ChangeConnectionCommand {
        return new ChangeConnectionCommand({ ...payload, factKey });
    }
}
