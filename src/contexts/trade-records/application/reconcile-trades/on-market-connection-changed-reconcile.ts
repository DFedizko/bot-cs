import { MarketConnectionChangedEvent } from "@/contexts/shared-kernel/events/market-connection-changed.event";
import type { EventListener } from "@/packages/application/event-listener";
import type { TradesReconciliation } from "./trades-reconciliation";

export class OnMarketConnectionChangedReconcile implements EventListener<MarketConnectionChangedEvent> {
    private wasLost = false;

    constructor(private readonly reconciliation: TradesReconciliation) {}

    subscribedTo(): string {
        return MarketConnectionChangedEvent.EVENT_NAME;
    }

    async on({ payload: { accountId, isConnected } }: MarketConnectionChangedEvent): Promise<void> {
        const isBack = isConnected && this.wasLost;
        this.wasLost = !isConnected;
        if (isBack) this.reconciliation.runSoon(accountId);
    }
}
