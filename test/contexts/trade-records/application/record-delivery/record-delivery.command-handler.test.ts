import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { RECORD_DELIVERY_HANDLER } from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { RecordDeliveryCommand } from "@/contexts/trade-records/application/record-delivery/record-delivery.command";
import { TradeRecordNotFoundError } from "@/contexts/trade-records/application/trade-record-not-found.error";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import {
    ASSET_ID,
    DELIVERED_AT,
    DEPOSIT_ID,
    fact,
    LISTED_CENTS,
    LISTED_REFERENCE_CENTS,
} from "../../domain/trade-record/__builders__/trade-record-history.builder";
import { listedRecord, soldRecord } from "../../domain/trade-record/__builders__/trade-record.builder";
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

    it("Should leave an item listed again on another deposit as it is", async () => {
        const record = soldRecord();
        record.cancelListing(fact("timed out"), "timed_out");
        record.list(fact("listed again"), {
            depositId: DEPOSIT_ID + 1,
            assetId: ASSET_ID,
            listedCents: LISTED_CENTS,
            listedReferenceCents: LISTED_REFERENCE_CENTS,
        });
        await saved(container, record);

        const recording = container
            .get(RECORD_DELIVERY_HANDLER)
            .handle(new RecordDeliveryCommand({ depositId: DEPOSIT_ID, at: DELIVERED_AT }));

        await expect(recording).rejects.toThrow(TradeRecordNotFoundError);
        expect((await projectionOf(container))[0].status).toBe(TradeRecordStatus.LISTED);
    });
});
