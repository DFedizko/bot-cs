import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { RECORD_DELIVERY_HANDLER } from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { RecordDeliveryCommand } from "@/contexts/trade-records/application/record-delivery/record-delivery.command";
import { DELIVERED_AT, DEPOSIT_ID, fact } from "../../domain/trade-record/__builders__/trade-record-history.builder";
import { listedRecord } from "../../domain/trade-record/__builders__/trade-record.builder";
import { projectionOf, saved } from "../__builders__/saved-trade-record.builder";

let container: Container;

describe("RecordDeliveryCommandHandler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should record when the buyer accepted the offer of the sold item", async () => {
        const record = listedRecord();
        record.sell(fact("sold"), null, null);
        await saved(container, record);

        await container
            .get(RECORD_DELIVERY_HANDLER)
            .handle(new RecordDeliveryCommand({ depositId: DEPOSIT_ID, at: DELIVERED_AT }));

        const [row] = await projectionOf(container);
        expect(row.deliveredAt).toBe(DELIVERED_AT);
    });
});
