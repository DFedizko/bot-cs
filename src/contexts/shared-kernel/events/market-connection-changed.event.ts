import { IntegrationEvent } from "@/packages/building-blocks/integration-event";

export type MarketConnectionChangedPayload = {
    accountId: number;
    isConnected: boolean;
    at: number;
    attempt: number | null;
};

export class MarketConnectionChangedEvent extends IntegrationEvent<MarketConnectionChangedPayload> {
    static readonly EVENT_NAME = "market_connection_changed";

    constructor(payload: MarketConnectionChangedPayload) {
        super({ name: MarketConnectionChangedEvent.EVENT_NAME, payload });
    }
}
