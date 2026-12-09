import type { DatabaseBackup } from "@/packages/infrastructure/database/database-backup";
import type { DatabaseMigrator } from "@/packages/infrastructure/database/database-migrator";
import type { DatabaseStartup } from "@/packages/infrastructure/database/database-startup";
import { identifier } from "../di/identifier";
import type { DrizzleDatabase } from "./drizzle-database";

export const DATABASE = identifier<DrizzleDatabase>("Database");
export const DATABASE_BACKUP = identifier<DatabaseBackup>("DatabaseBackup");
export const DATABASE_MIGRATOR = identifier<DatabaseMigrator>("DatabaseMigrator");
export const DATABASE_STARTUP = identifier<DatabaseStartup>("DatabaseStartup");
