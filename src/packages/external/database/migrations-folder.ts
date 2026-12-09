import { resolve } from "node:path";

const REPOSITORY_ROOT = "../../../..";

export const MIGRATIONS_FOLDER = resolve(import.meta.dir, REPOSITORY_ROOT, "migrations");
