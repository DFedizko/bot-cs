import { rm } from "node:fs/promises";
import { join } from "node:path";
import { $ } from "bun";
import {
    commitFiles,
    newRepository,
    REPOSITORY,
    SANDBOX_ENV,
    temporaryFolder,
} from "./__builders__/git-sandbox.builder";

const CHANGES_SCRIPT = join(REPOSITORY, "deploy", "changes.sh");
const BASE = "HEAD^1";
const OLD_DOCUMENT = "old.json";
const SAME_DOCUMENT = "same.json";
const NEW_DOCUMENT = "new.json";
const NO_DOCUMENT = "missing.json";
const NOTHING = "bot=false\nweb=false\n";
const ONLY_BOT = "bot=true\nweb=false\n";
const ONLY_WEB = "bot=false\nweb=true\n";
const BOTH = "bot=true\nweb=true\n";

let folder: string;

const changesOf = async (paths: string[], document = SAME_DOCUMENT): Promise<string> => {
    await commitFiles(folder, "change", Object.fromEntries(paths.map((path) => [path, "changed"])));
    return $`bash ${CHANGES_SCRIPT} ${BASE} ${OLD_DOCUMENT} ${document}`.cwd(folder).env(SANDBOX_ENV).text();
};

beforeEach(async () => {
    folder = await temporaryFolder();
    await newRepository(folder);
    await commitFiles(folder, "first", {
        [OLD_DOCUMENT]: "{}",
        [SAME_DOCUMENT]: "{}",
        [NEW_DOCUMENT]: '{"paths":{}}',
        "src/moved.ts": "first",
    });
});

afterEach(async () => {
    await rm(folder, { recursive: true, force: true });
});

describe("changes.sh", () => {
    it.each([
        ["nothing for docs", ["README.md", "web/CLAUDE.md", "adr/0001.md", ".github/assets/a.png"], NOTHING],
        ["only the web app for its files", ["web/src/a.ts", "web/bun.lock"], ONLY_WEB],
        ["only the bot for its files", ["src/a.ts", "test/a.ts"], ONLY_BOT],
        ["only the bot for the root dependencies", ["package.json", "bun.lock", "tsconfig.json"], ONLY_BOT],
        ["only the bot for the deploy scripts", ["deploy/deploy.sh"], ONLY_BOT],
        ["both for what Docker lets in", [".dockerignore"], BOTH],
        ["both for the workflows", [".github/workflows/checks.yaml"], BOTH],
        ["both for a file nobody knows", ["web/new", "new"], BOTH],
    ])("Should check %s", async (_name, paths, expected) => {
        expect(await changesOf(paths)).toBe(expected);
    });

    it("Should check the web app when the bot changes the API document", async () => {
        expect(await changesOf(["src/a.ts"], NEW_DOCUMENT)).toBe(BOTH);
    });

    it("Should check the web app when an API document is missing", async () => {
        expect(await changesOf(["src/a.ts"], NO_DOCUMENT)).toBe(BOTH);
    });

    it("Should fail when the base commit is unknown", async () => {
        const attempt = $`bash ${CHANGES_SCRIPT} unknown ${OLD_DOCUMENT} ${SAME_DOCUMENT}`.cwd(folder).quiet().text();

        await expect(attempt).rejects.toThrow();
    });

    it("Should check the bot when a file moves from it to the web app", async () => {
        await $`mkdir web && git mv src/moved.ts web/moved.ts`.cwd(folder).env(SANDBOX_ENV).quiet();

        expect(await changesOf([])).toBe(BOTH);
    });
});
