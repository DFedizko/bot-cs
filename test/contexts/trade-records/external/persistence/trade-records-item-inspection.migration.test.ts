import { notInspected } from "@/contexts/shared-kernel/domain/__builders__/item-inspection.builder";
import { migratedWithData } from "@/packages/external/database/__builders__/migrated-database.builder";
import { TradeRecordsProjectionDaoDrizzle } from "@/contexts/trade-records/external/daos/trade-records-projection.dao.drizzle";
import {
    ACCOUNT_ID,
    BOUGHT_AT,
    MARKET_HASH_NAME,
    PURCHASE_CENTS,
    PURCHASE_ID,
    WEAR_FLOAT,
} from "../../domain/trade-record/__builders__/trade-record-history.builder";

const INSPECTION_MIGRATION = "0012_add_item_inspection";
const RECORD_ID = "0193a0a0-0000-7000-8000-000000000012";
const OLD_RECORD = `INSERT INTO trade_records
    (trade_record_id, account_id, market_hash_name, wear_float, origin, status, purchase_id, purchase_cents, bought_at,
     stream_version, updated_at)
    VALUES ('${RECORD_ID}', ${ACCOUNT_ID}, '${MARKET_HASH_NAME}', ${WEAR_FLOAT}, 'bot', 'bought', ${PURCHASE_ID},
     ${PURCHASE_CENTS}, ${BOUGHT_AT}, 1, ${BOUGHT_AT})`;

describe("trade_records item inspection migration", () => {
    it("Should keep the old records and their rounded float, with the inspection unknown", async () => {
        const database = await migratedWithData(INSPECTION_MIGRATION, OLD_RECORD);

        const rows = await new TradeRecordsProjectionDaoDrizzle(database).readAll();

        expect(rows).toEqual([
            expect.objectContaining({ tradeRecordId: RECORD_ID, wearFloat: WEAR_FLOAT, ...notInspected() }),
        ]);
    });
});
