import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import {
    TRADE_LOCK_END_HANDLER,
    TRADE_RECORD_EVENTS_DAO,
    TRADE_RECORDS_PROJECTION_DAO,
    TRADE_RECORDS_REBUILDER,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { RecordTradeLockEndCommand } from "@/contexts/trade-records/application/record-trade-lock-end/record-trade-lock-end.command";
import {
    PURCHASE_ID,
    RECEIVED_AT,
    TRADE_LOCK_ENDS_AT,
} from "../../domain/trade-record/__builders__/trade-record-history.builder";
import { lockedRecord } from "../../domain/trade-record/__builders__/trade-record.builder";
import { projectionOf, saved } from "../__builders__/saved-trade-record.builder";

const REPORTED_AT = RECEIVED_AT + 600_000;
const recordTradeLockEnd = () =>
    new RecordTradeLockEndCommand({
        purchaseId: PURCHASE_ID,
        tradeLockEndsAt: TRADE_LOCK_ENDS_AT,
        at: REPORTED_AT,
    });

let container: Container;

describe("RecordTradeLockEndCommandHandler", () => {
    beforeEach(async () => {
        container = testContainer();
        await saved(container, lockedRecord());
    });

    it("Should project the lock's end CSGOEmpire reported", async () => {
        await container.get(TRADE_LOCK_END_HANDLER).handle(recordTradeLockEnd());

        const [row] = await projectionOf(container);
        expect(row.tradeLockEndsAt).toBe(TRADE_LOCK_ENDS_AT);
    });

    it("Should keep the fact with its own key, dated when it was reported", async () => {
        await container.get(TRADE_LOCK_END_HANDLER).handle(recordTradeLockEnd());

        const recorded = (await container.get(TRADE_RECORD_EVENTS_DAO).readAll()).at(-1);
        expect(recorded).toMatchObject({
            eventType: "trade_record.trade_lock_end_reported",
            factKey: `purchase:${PURCHASE_ID}:trade_lock_end`,
            occurredAt: REPORTED_AT,
        });
    });

    it("Should rebuild the same record from the events alone", async () => {
        await container.get(TRADE_LOCK_END_HANDLER).handle(recordTradeLockEnd());
        const projected = await projectionOf(container);
        await container.get(TRADE_RECORDS_PROJECTION_DAO).replaceAll([]);

        await container.get(TRADE_RECORDS_REBUILDER).rebuild();

        expect(await projectionOf(container)).toEqual(projected);
    });
});
