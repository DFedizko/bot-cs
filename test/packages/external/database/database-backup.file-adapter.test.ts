import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseBackupFileAdapter } from "@/packages/external/database/database-backup.file-adapter";
import { IN_MEMORY_DATABASE } from "@/packages/external/database/drizzle-database";
import { ClockFakeAdapter, START_OF_TEST_MS } from "@/packages/external/clock/clock.fake-adapter";

const FOLDER_PREFIX = "bot-cs-backup-";
const DATABASE_FILE = "bot.sqlite";
const BACKUPS_FOLDER = "backups";
const DATABASE_CONTENT = "database pages";
const FIRST_BACKUP = "bot-2025-02-19T21-20-00.000Z.sqlite";
const KEPT_BACKUPS = 2;
const ONE_MINUTE_MS = 60_000;
const BACKUPS_TAKEN = 3;

let folder: string;

const databasePath = () => join(folder, DATABASE_FILE);
const backupsIn = async () => (await readdir(join(folder, BACKUPS_FOLDER)).catch(() => [])).toSorted();
const backup = (clock = new ClockFakeAdapter(), path = databasePath()) =>
    new DatabaseBackupFileAdapter(path, clock, KEPT_BACKUPS);

const takeBackupsEveryMinute = async (count: number, clock: ClockFakeAdapter) =>
    Array.from({ length: count }).reduce<Promise<void>>(async (previous) => {
        await previous;
        await backup(clock).backUp();
        clock.advance(ONE_MINUTE_MS);
    }, Promise.resolve());

describe("DatabaseBackupFileAdapter", () => {
    beforeEach(async () => {
        folder = await mkdtemp(join(tmpdir(), FOLDER_PREFIX));
    });

    afterEach(async () => {
        await rm(folder, { recursive: true, force: true });
    });

    it("Should copy the database file into a backup named after the time", async () => {
        await Bun.write(databasePath(), DATABASE_CONTENT);

        await backup().backUp();

        expect(await Bun.file(join(folder, BACKUPS_FOLDER, FIRST_BACKUP)).text()).toBe(DATABASE_CONTENT);
    });

    it("Should take no backup when the database file doesn't exist yet", async () => {
        await backup().backUp();

        expect(await backupsIn()).toEqual([]);
    });

    it("Should take no backup of a database file that was just created empty", async () => {
        await Bun.write(databasePath(), "");

        await backup().backUp();

        expect(await backupsIn()).toEqual([]);
    });

    it("Should take no backup of an in-memory database", async () => {
        await backup(new ClockFakeAdapter(), IN_MEMORY_DATABASE).backUp();

        expect(await backupsIn()).toEqual([]);
    });

    it("Should keep only the latest backups", async () => {
        await Bun.write(databasePath(), DATABASE_CONTENT);

        await takeBackupsEveryMinute(BACKUPS_TAKEN, new ClockFakeAdapter(START_OF_TEST_MS));

        expect(await backupsIn()).toEqual([
            "bot-2025-02-19T21-21-00.000Z.sqlite",
            "bot-2025-02-19T21-22-00.000Z.sqlite",
        ]);
    });

    it("Should not delete other files in the backups folder", async () => {
        await Bun.write(databasePath(), DATABASE_CONTENT);
        await Bun.write(join(folder, BACKUPS_FOLDER, "notes.txt"), DATABASE_CONTENT);

        await takeBackupsEveryMinute(BACKUPS_TAKEN, new ClockFakeAdapter());

        expect(await backupsIn()).toContain("notes.txt");
    });
});
