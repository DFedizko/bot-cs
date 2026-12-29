import { openDrizzleDatabase, type DrizzleDatabase } from "@/packages/external/database/drizzle-database";
import { MIGRATIONS_FOLDER } from "@/packages/external/database/migrations-folder";

type Journal = { entries: { tag: string }[] };

const IN_MEMORY_DATABASE = ":memory:";
const JOURNAL = `${MIGRATIONS_FOLDER}/meta/_journal.json`;
const STATEMENT_BREAKPOINT = "--> statement-breakpoint";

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

export const migratedWithData = async (migration: string, insertOldData: string): Promise<DrizzleDatabase> => {
    const database = openDrizzleDatabase(IN_MEMORY_DATABASE);
    const tags = await migrationTags();
    const position = tags.indexOf(migration);
    if (position < 0) throw new Error(`No migration ${migration}`);
    await applyInOrder(database, tags.slice(0, position));
    database.$client.run(insertOldData);
    await applyInOrder(database, tags.slice(position));
    return database;
};
