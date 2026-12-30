import { IntegrationEvent } from "@/packages/building-blocks/integration-event";

export type TradeLockEndedPayload = {
    accountId: number;
    purchaseId: number;
    steamOfferId: string;
};

export class TradeLockEndedEvent extends IntegrationEvent<TradeLockEndedPayload> {
    static readonly EVENT_NAME = "trade_lock_ended";

    constructor(payload: TradeLockEndedPayload) {
        super({ name: TradeLockEndedEvent.EVENT_NAME, payload });
    }
}
