import { migrate } from "drizzle-orm/bun-sqlite/migrator";
import type { DatabaseMigrator } from "@/packages/infrastructure/database/database-migrator";
import type { DrizzleDatabase } from "./drizzle-database";
import { MIGRATIONS_FOLDER } from "./migrations-folder";

export class DatabaseMigratorDrizzleAdapter implements DatabaseMigrator {
    constructor(
        private readonly database: DrizzleDatabase,
        private readonly migrationsFolder: string = MIGRATIONS_FOLDER,
    ) {}

    migrate(): void {
        migrate(this.database, { migrationsFolder: this.migrationsFolder });
    }
}
