import type { DatabaseBackup } from "@/packages/infrastructure/database/database-backup";
import type { DatabaseMigrator } from "@/packages/infrastructure/database/database-migrator";
import { DatabaseStartup } from "@/packages/infrastructure/database/database-startup";

const BACKUP = "backup";
const MIGRATION = "migration";
const MIGRATION_FAILURE = "broken migration";

const recordingSteps = (steps: string[]) => ({
    backup: { backUp: async () => void steps.push(BACKUP) } satisfies DatabaseBackup,
    migrator: { migrate: () => void steps.push(MIGRATION) } satisfies DatabaseMigrator,
});

const failingMigrator = (): DatabaseMigrator => ({
    migrate: () => {
        throw new Error(MIGRATION_FAILURE);
    },
});

describe("DatabaseStartup", () => {
    it("Should back up the database before migrating it", async () => {
        const steps: string[] = [];
        const { backup, migrator } = recordingSteps(steps);

        await new DatabaseStartup(backup, migrator).prepare();

        expect(steps).toEqual([BACKUP, MIGRATION]);
    });

    it("Should fail when a migration fails", async () => {
        const { backup } = recordingSteps([]);

        const preparing = new DatabaseStartup(backup, failingMigrator()).prepare();

        expect(preparing).rejects.toThrow(MIGRATION_FAILURE);
    });

    it("Should not migrate when the backup fails", async () => {
        const steps: string[] = [];
        const { migrator } = recordingSteps(steps);
        const backup: DatabaseBackup = { backUp: () => Promise.reject(new Error(BACKUP)) };

        await new DatabaseStartup(backup, migrator).prepare().catch(() => undefined);

        expect(steps).toEqual([]);
    });
});
