import { migratedWithData } from "@/packages/external/database/__builders__/migrated-database.builder";
import { TradeRecordsProjectionDaoDrizzle } from "@/contexts/trade-records/external/daos/trade-records-projection.dao.drizzle";
import {
    ACCOUNT_ID,
    BOUGHT_AT,
    MARKET_HASH_NAME,
    PURCHASE_CENTS,
    PURCHASE_ID,
    REFERENCE_CENTS,
} from "../../domain/trade-record/__builders__/trade-record-history.builder";

const REFERENCE_MIGRATION = "0008_rename_reference_prices";
const RECORD_ID = "0193a0a0-0000-7000-8000-000000000008";
const ABOVE_REFERENCE_BPS = -476;
const ABOVE_REFERENCE_INDEX = "trade_records_above_reference";
const OLD_RECORD = `INSERT INTO trade_records
    (trade_record_id, account_id, market_hash_name, origin, status, purchase_id, purchase_cents,
     purchase_recommended_cents, purchase_above_recommended_bps, bought_at, stream_version, updated_at)
    VALUES ('${RECORD_ID}', ${ACCOUNT_ID}, '${MARKET_HASH_NAME}', 'bot', 'bought', ${PURCHASE_ID}, ${PURCHASE_CENTS},
     ${REFERENCE_CENTS}, ${ABOVE_REFERENCE_BPS}, ${BOUGHT_AT}, 2, ${BOUGHT_AT})`;

describe("trade_records reference prices migration", () => {
    it("Should keep the prices saved under the old names", async () => {
        const database = await migratedWithData(REFERENCE_MIGRATION, OLD_RECORD);

        const rows = await new TradeRecordsProjectionDaoDrizzle(database).readAll();

        expect(rows).toEqual([
            expect.objectContaining({
                tradeRecordId: RECORD_ID,
                purchaseCents: PURCHASE_CENTS,
                purchaseReferenceCents: REFERENCE_CENTS,
                purchaseAboveReferenceBps: ABOVE_REFERENCE_BPS,
                listedReferenceCents: null,
                saleReferenceCents: null,
            }),
        ]);
    });

    it("Should keep the percentage indexed for the sort", async () => {
        const database = await migratedWithData(REFERENCE_MIGRATION, OLD_RECORD);

        const columns = database.$client.query(`PRAGMA index_info('${ABOVE_REFERENCE_INDEX}')`).all();

        expect(columns).toEqual([expect.objectContaining({ name: "purchase_above_reference_bps" })]);
    });
});
