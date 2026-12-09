import { openDrizzleDatabase, type DrizzleDatabase } from "@/packages/external/database/drizzle-database";
import { DatabaseMigratorDrizzleAdapter } from "@/packages/external/database/database-migrator.drizzle-adapter";
import { MIGRATIONS_FOLDER } from "@/packages/external/database/migrations-folder";

const IN_MEMORY_DATABASE = ":memory:";
const JOURNAL = `${MIGRATIONS_FOLDER}/meta/_journal.json`;

type Journal = { entries: unknown[] };
type Count = { applied: number };

const appliedMigrations = (database: DrizzleDatabase): number | undefined =>
    database.$client.query<Count, []>("SELECT COUNT(*) AS applied FROM __drizzle_migrations").get()?.applied;

const journaledMigrations = async (): Promise<number> => ((await Bun.file(JOURNAL).json()) as Journal).entries.length;

describe("DatabaseMigratorDrizzleAdapter", () => {
    it("Should apply every migration to an empty database", async () => {
        const database = openDrizzleDatabase(IN_MEMORY_DATABASE);

        new DatabaseMigratorDrizzleAdapter(database).migrate();

        expect(appliedMigrations(database)).toBe(await journaledMigrations());
    });

    it("Should not apply a migration twice", async () => {
        const database = openDrizzleDatabase(IN_MEMORY_DATABASE);
        const migrator = new DatabaseMigratorDrizzleAdapter(database);
        migrator.migrate();

        migrator.migrate();

        expect(appliedMigrations(database)).toBe(await journaledMigrations());
    });
});
