import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { Database } from "bun:sqlite";
import { drizzle, type BunSQLiteDatabase } from "drizzle-orm/bun-sqlite";

export const IN_MEMORY_DATABASE = ":memory:";

export type DrizzleDatabase = BunSQLiteDatabase & { $client: Database };

const createFolderOf = (path: string): void => {
    if (path !== IN_MEMORY_DATABASE) mkdirSync(dirname(path), { recursive: true });
};

export const openDrizzleDatabase = (path: string): DrizzleDatabase => {
    createFolderOf(path);
    return drizzle({ client: new Database(path, { strict: true }) });
};
