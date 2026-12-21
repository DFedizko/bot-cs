import { openDrizzleDatabase, type DrizzleDatabase } from "@/packages/external/database/drizzle-database";
import { MIGRATIONS_FOLDER } from "@/packages/external/database/migrations-folder";
import { TradeRecordPurchaseAttemptsDaoDrizzle } from "@/contexts/trade-records/external/daos/trade-record-purchase-attempts.dao.drizzle";
import { BotAttemptKind } from "@/contexts/trade-records/domain/trade-record/bot-attempt";

type Journal = { entries: { tag: string }[] };

const IN_MEMORY_DATABASE = ":memory:";
const JOURNAL = `${MIGRATIONS_FOLDER}/meta/_journal.json`;
const STATEMENT_BREAKPOINT = "--> statement-breakpoint";
const ATTEMPT_MIGRATION = "0004_record_each_bot_attempt";
const ACCOUNT_ID = 7170787;
const DEPOSIT_ID = 368099236;
const ATTEMPTED_AT = 1_797_877_143_600;
const OLD_ATTEMPT = `INSERT INTO trade_record_purchase_attempts (account_id, deposit_id, attempted_at) VALUES (${ACCOUNT_ID}, ${DEPOSIT_ID}, ${ATTEMPTED_AT})`;

const migrationTags = async (): Promise<string[]> =>
    ((await Bun.file(JOURNAL).json()) as Journal).entries.map(({ tag }) => tag);

const apply = async (database: DrizzleDatabase, tag: string): Promise<void> => {
    const sql = await Bun.file(`${MIGRATIONS_FOLDER}/${tag}.sql`).text();
    sql.split(STATEMENT_BREAKPOINT)
        .map((statement) => statement.trim())
        .filter(Boolean)
        .forEach((statement) => database.$client.run(statement));
};

const applyInOrder = (database: DrizzleDatabase, tags: string[]): Promise<void> =>
    tags.reduce((previous, tag) => previous.then(() => apply(database, tag)), Promise.resolve());

const migrateAnOldAttempt = async (): Promise<DrizzleDatabase> => {
    const database = openDrizzleDatabase(IN_MEMORY_DATABASE);
    const tags = await migrationTags();
    await applyInOrder(database, tags.slice(0, tags.indexOf(ATTEMPT_MIGRATION)));
    database.$client.run(OLD_ATTEMPT);
    await apply(database, ATTEMPT_MIGRATION);
    return database;
};

describe("trade_record_purchase_attempts migration", () => {
    it("Should keep an attempt recorded before the bid values as one whose bid is unknown", async () => {
        const database = await migrateAnOldAttempt();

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
