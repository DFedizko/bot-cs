import { mkdir, mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { $ } from "bun";

const FOLDER_PREFIX = "bot-cs-deploy-";
const FAKES = join(import.meta.dir, "..", "__fakes__");
const AUTHOR = { name: "Test", email: "test@example.com" };

export const REPOSITORY = join(import.meta.dir, "..", "..", "..");

export const SANDBOX_ENV = {
    HOME: tmpdir(),
    PATH: `${FAKES}:${dirname(process.execPath)}:${Bun.env.PATH}`,
    GIT_CONFIG_NOSYSTEM: "1",
    GIT_AUTHOR_NAME: AUTHOR.name,
    GIT_AUTHOR_EMAIL: AUTHOR.email,
    GIT_COMMITTER_NAME: AUTHOR.name,
    GIT_COMMITTER_EMAIL: AUTHOR.email,
};

export type Files = Record<string, string>;

export const temporaryFolder = (): Promise<string> => mkdtemp(join(tmpdir(), FOLDER_PREFIX));

export const writeFiles = async (folder: string, files: Files): Promise<void> => {
    await Promise.all(
        Object.entries(files).map(async ([path, content]) => {
            await mkdir(dirname(join(folder, path)), { recursive: true });
            await Bun.write(join(folder, path), content);
        }),
    );
};

export const git = async (folder: string, ...args: string[]): Promise<string> =>
    (await $`git ${args}`.cwd(folder).env(SANDBOX_ENV).quiet().text()).trim();

export const commitFiles = async (folder: string, message: string, files: Files): Promise<string> => {
    await writeFiles(folder, files);
    await git(folder, "add", "--all");
    await git(folder, "commit", "--quiet", "--message", message);
    return git(folder, "rev-parse", "HEAD");
};

export const newRepository = async (folder: string): Promise<void> => {
    await mkdir(folder, { recursive: true });
    await git(folder, "init", "--quiet", "--initial-branch", "main");
};
