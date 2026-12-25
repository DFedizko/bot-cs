import { AUTH_ENV } from "@/__builders__/auth-env.builder";
import { silentLogs } from "@/__builders__/silent-logs.builder";
import { Container } from "inversify";
import { PackagesModule } from "@/packages/external/di/packages.module";
import { DatabaseModule } from "@/packages/external/database/database.module";
import {
    DATABASE,
    DATABASE_BACKUP,
    DATABASE_MIGRATOR,
    DATABASE_STARTUP,
} from "@/packages/external/database/database.identifiers";
import { DatabaseBackupFileAdapter } from "@/packages/external/database/database-backup.file-adapter";
import { DatabaseMigratorDrizzleAdapter } from "@/packages/external/database/database-migrator.drizzle-adapter";
import { DatabaseStartup } from "@/packages/infrastructure/database/database-startup";
import { IN_MEMORY_DATABASE } from "@/packages/external/database/drizzle-database";

const API_KEY = "api-key";
const ANY_FREE_PORT = 0;
const MIGRATIONS_TABLE = "__drizzle_migrations";
const BINDINGS = [
    { identifier: DATABASE_BACKUP, implementation: DatabaseBackupFileAdapter },
    { identifier: DATABASE_MIGRATOR, implementation: DatabaseMigratorDrizzleAdapter },
    { identifier: DATABASE_STARTUP, implementation: DatabaseStartup },
];

let container: Container;

describe("DatabaseModule", () => {
    beforeEach(() => {
        container = new Container();
        container.load(
            new PackagesModule({
                NODE_ENV: "production",
                CSGOEMPIRE_API_KEY: API_KEY,
                HTTP_PORT: ANY_FREE_PORT,
                DATABASE_PATH: IN_MEMORY_DATABASE,
                ...AUTH_ENV,
            }),
            new DatabaseModule(),
        );
        silentLogs(container);
    });

    it.each(BINDINGS)(
        "Should bind $identifier.description to $implementation.name",
        ({ identifier, implementation }) => {
            const instance = container.get(identifier);

            expect(instance).toBeInstanceOf(implementation);
        },
    );

    it("Should share one database client", () => {
        const database = container.get(DATABASE);

        expect(container.get(DATABASE)).toBe(database);
    });

    it("Should migrate the database it shares on startup", async () => {
        await container.get(DATABASE_STARTUP).prepare();

        expect(
            container
                .get(DATABASE)
                .$client.query(`SELECT name FROM sqlite_master WHERE name = '${MIGRATIONS_TABLE}'`)
                .get(),
        ).toEqual({ name: MIGRATIONS_TABLE });
    });
});
