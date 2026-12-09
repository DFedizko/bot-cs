import { ContainerModule, type ContainerModuleLoadOptions } from "inversify";
import type { Clock } from "@/packages/application/clock";
import type { DatabaseBackup } from "@/packages/infrastructure/database/database-backup";
import type { DatabaseMigrator } from "@/packages/infrastructure/database/database-migrator";
import { DatabaseStartup } from "@/packages/infrastructure/database/database-startup";
import { CLOCK, ENV } from "../di/packages.identifiers";
import { DatabaseBackupFileAdapter } from "./database-backup.file-adapter";
import { DatabaseMigratorDrizzleAdapter } from "./database-migrator.drizzle-adapter";
import { openDrizzleDatabase, type DrizzleDatabase } from "./drizzle-database";
import { DATABASE, DATABASE_BACKUP, DATABASE_MIGRATOR, DATABASE_STARTUP } from "./database.identifiers";

export class DatabaseModule extends ContainerModule {
    constructor() {
        super((options) => DatabaseModule.bindAll(options));
    }

    private static bindAll({ bind }: ContainerModuleLoadOptions): void {
        bind(DATABASE)
            .toResolvedValue((env: AppEnv) => openDrizzleDatabase(env.DATABASE_PATH), [ENV])
            .inSingletonScope();
        bind(DATABASE_BACKUP)
            .toResolvedValue(
                (env: AppEnv, clock: Clock) => new DatabaseBackupFileAdapter(env.DATABASE_PATH, clock),
                [ENV, CLOCK],
            )
            .inSingletonScope();
        bind(DATABASE_MIGRATOR)
            .toResolvedValue((database: DrizzleDatabase) => new DatabaseMigratorDrizzleAdapter(database), [DATABASE])
            .inSingletonScope();
        bind(DATABASE_STARTUP)
            .toResolvedValue(
                (backup: DatabaseBackup, migrator: DatabaseMigrator) => new DatabaseStartup(backup, migrator),
                [DATABASE_BACKUP, DATABASE_MIGRATOR],
            )
            .inSingletonScope();
    }
}
