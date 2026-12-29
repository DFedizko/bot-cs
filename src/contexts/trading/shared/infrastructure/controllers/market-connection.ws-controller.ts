import { MarketConnectionChangedEvent } from "@/contexts/shared-kernel/events/market-connection-changed.event";
import type { Clock } from "@/packages/application/clock";
import type { EventBus } from "@/packages/application/event-bus";
import type { CsgWsClient } from "../csgoempire/csg.ws-client";
import type { InitEvent } from "../csgoempire/ws-events/init";

export class MarketConnectionWsController {
    private static readonly NO_ATTEMPT = null;

    constructor(
        private readonly wsClient: CsgWsClient,
        private readonly integrationBus: EventBus,
        private readonly clock: Clock,
    ) {
        wsClient.on("init", ({ authenticated }: InitEvent) => {
            if (authenticated) this.announce(true);
        });
        wsClient.on("disconnect", () => this.announce(false));
        wsClient.on("reconnect_attempt", (attempt: number) => this.announce(false, attempt));
    }

    private announce(isConnected: boolean, attempt: number | null = MarketConnectionWsController.NO_ATTEMPT): void {
        const { accountId } = this.wsClient;
        const change = { accountId, isConnected, at: this.clock.now(), attempt };
        void this.integrationBus.publish([new MarketConnectionChangedEvent(change)]);
    }
}
