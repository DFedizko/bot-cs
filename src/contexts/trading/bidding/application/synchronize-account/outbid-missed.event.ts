import { ApplicationEvent } from "@/packages/building-blocks/application-event";

type Payload = { accountId: number };

export class OutbidMissedEvent extends ApplicationEvent<Payload> {
    static readonly EVENT_NAME = "outbid_missed";

    constructor(payload: Payload) {
        super({ payload, name: OutbidMissedEvent.EVENT_NAME });
    }
}
