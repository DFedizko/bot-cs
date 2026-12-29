import { migratedWithData } from "@/packages/external/database/__builders__/migrated-database.builder";
import { TradeRecordPurchaseAttemptsDaoDrizzle } from "@/contexts/trade-records/external/daos/trade-record-purchase-attempts.dao.drizzle";
import { BotAttemptKind } from "@/contexts/trade-records/domain/trade-record/bot-attempt";

const ATTEMPT_MIGRATION = "0004_record_each_bot_attempt";
const ACCOUNT_ID = 9000002;
const DEPOSIT_ID = 900000014;
const ATTEMPTED_AT = 1_700_000_000_000;
const OLD_ATTEMPT = `INSERT INTO trade_record_purchase_attempts (account_id, deposit_id, attempted_at) VALUES (${ACCOUNT_ID}, ${DEPOSIT_ID}, ${ATTEMPTED_AT})`;

describe("trade_record_purchase_attempts migration", () => {
    it("Should keep an attempt recorded before the bid values as one whose bid is unknown", async () => {
        const database = await migratedWithData(ATTEMPT_MIGRATION, OLD_ATTEMPT);

        const attempts = await new TradeRecordPurchaseAttemptsDaoDrizzle(database).findAll(ACCOUNT_ID, DEPOSIT_ID);

        expect(attempts).toEqual([
            {
                accountId: ACCOUNT_ID,
                depositId: DEPOSIT_ID,
                kind: BotAttemptKind.UNKNOWN,
                valueCents: null,
                attemptedAt: ATTEMPTED_AT,
            },
        ]);
    });
});
