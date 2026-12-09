import type { DatabaseBackup } from "./database-backup";
import type { DatabaseMigrator } from "./database-migrator";

export class DatabaseStartup {
    constructor(
        private readonly backup: DatabaseBackup,
        private readonly migrator: DatabaseMigrator,
    ) {}

    async prepare(): Promise<void> {
        await this.backup.backUp();
        this.migrator.migrate();
    }
}
