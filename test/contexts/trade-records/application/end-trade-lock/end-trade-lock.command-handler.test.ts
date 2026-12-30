import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import {
    END_TRADE_LOCK_HANDLER,
    TRADE_RECORD_EVENTS_DAO,
    TRADE_RECORDS_PROJECTION_DAO,
    TRADE_RECORDS_REBUILDER,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { EndTradeLockCommand } from "@/contexts/trade-records/application/end-trade-lock/end-trade-lock.command";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import { PURCHASE_ID, TRADE_LOCK_ENDS_AT } from "../../domain/trade-record/__builders__/trade-record-history.builder";
import { listedRecord, receivedRecord } from "../../domain/trade-record/__builders__/trade-record.builder";
import { projectionOf, saved } from "../__builders__/saved-trade-record.builder";

const endTradeLock = () => new EndTradeLockCommand({ purchaseId: PURCHASE_ID, at: TRADE_LOCK_ENDS_AT });
const unlocksOf = async () =>
    (await container.get(TRADE_RECORD_EVENTS_DAO).readAll()).filter(
        ({ eventType }) => eventType === "trade_record.unlocked",
    );

let container: Container;

describe("EndTradeLockCommandHandler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should make the item tradable since its lock's end", async () => {
        await saved(container, receivedRecord());

        await container.get(END_TRADE_LOCK_HANDLER).handle(endTradeLock());

        const [{ status }] = await projectionOf(container);
        const [{ occurredAt }] = await unlocksOf();
        expect({ status, occurredAt }).toEqual({
            status: TradeRecordStatus.TRADABLE,
            occurredAt: TRADE_LOCK_ENDS_AT,
        });
    });

    it("Should unlock only once", async () => {
        await saved(container, receivedRecord());
        await container.get(END_TRADE_LOCK_HANDLER).handle(endTradeLock());

        await container.get(END_TRADE_LOCK_HANDLER).handle(endTradeLock());

        expect(await unlocksOf()).toHaveLength(1);
    });

    it("Should leave an item listed meanwhile as it is", async () => {
        await saved(container, listedRecord());

        await container.get(END_TRADE_LOCK_HANDLER).handle(endTradeLock());

        const [row] = await projectionOf(container);
        expect({ status: row.status, unlocks: (await unlocksOf()).length }).toEqual({
            status: TradeRecordStatus.LISTED,
            unlocks: 1,
        });
    });

    it("Should rebuild the same record from the events alone", async () => {
        await saved(container, receivedRecord());
        await container.get(END_TRADE_LOCK_HANDLER).handle(endTradeLock());
        const projected = await projectionOf(container);
        await container.get(TRADE_RECORDS_PROJECTION_DAO).replaceAll([]);

        await container.get(TRADE_RECORDS_REBUILDER).rebuild();

        expect(await projectionOf(container)).toEqual(projected);
    });
});
