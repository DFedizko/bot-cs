import { mkdir, readdir, rm } from "node:fs/promises";
import { basename, dirname, extname, join } from "node:path";
import type { Clock } from "@/packages/application/clock";
import type { DatabaseBackup } from "@/packages/infrastructure/database/database-backup";
import { IN_MEMORY_DATABASE } from "./drizzle-database";

export class DatabaseBackupFileAdapter implements DatabaseBackup {
    static readonly BACKUPS_FOLDER = "backups";
    static readonly DEFAULT_KEPT_BACKUPS = 10;
    private static readonly EMPTY_FILE_SIZE = 0;
    private static readonly TIME_SEPARATOR = /:/g;
    private static readonly FILE_TIME_SEPARATOR = "-";
    private readonly folder: string;
    private readonly prefix: string;
    private readonly extension: string;

    constructor(
        private readonly databasePath: string,
        private readonly clock: Clock,
        private readonly keptBackups: number = DatabaseBackupFileAdapter.DEFAULT_KEPT_BACKUPS,
    ) {
        this.folder = join(dirname(databasePath), DatabaseBackupFileAdapter.BACKUPS_FOLDER);
        this.extension = extname(databasePath);
        this.prefix = `${basename(databasePath, this.extension)}-`;
    }

    async backUp(): Promise<void> {
        if (!(await this.hasDatabaseFile())) return;
        await mkdir(this.folder, { recursive: true });
        await Bun.write(join(this.folder, this.nameBackup()), Bun.file(this.databasePath));
        await this.pruneOldBackups();
    }

    private async hasDatabaseFile(): Promise<boolean> {
        if (this.databasePath === IN_MEMORY_DATABASE) return false;
        const file = Bun.file(this.databasePath);
        return (await file.exists()) && file.size > DatabaseBackupFileAdapter.EMPTY_FILE_SIZE;
    }

    private nameBackup(): string {
        const time = new Date(this.clock.now()).toISOString();
        const fileTime = time.replace(
            DatabaseBackupFileAdapter.TIME_SEPARATOR,
            DatabaseBackupFileAdapter.FILE_TIME_SEPARATOR,
        );
        return `${this.prefix}${fileTime}${this.extension}`;
    }

    private async pruneOldBackups(): Promise<void> {
        const backups = (await readdir(this.folder)).filter((name) => this.isBackup(name)).toSorted();
        const outdated = backups.slice(0, Math.max(backups.length - this.keptBackups, 0));
        await Promise.all(outdated.map((name) => rm(join(this.folder, name))));
    }

    private isBackup(name: string): boolean {
        return name.startsWith(this.prefix) && name.endsWith(this.extension);
    }
}
