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
import type { Files } from "./__builders__/git-sandbox.builder";

const TAGS_SCRIPT = join(REPOSITORY, "deploy", "image-tags.sh");
const DOCKERIGNORE = ".dockerignore";
const API_DOCUMENT = "openapi.json";
const TAG_LINES = /^bot=([0-9a-f]{40})\nweb=([0-9a-f]{40})\n$/;
const WEB_FOLDER = "web/";
const ALLOWED = /^!(.+)$/gm;

type Tags = { bot?: string; web?: string };

let folder: string;
let rules: string;
let before: Tags;

const tags = async (): Promise<Tags> => {
    const output = await $`bash ${TAGS_SCRIPT} ${API_DOCUMENT}`.cwd(folder).env(SANDBOX_ENV).text();
    const [, bot, web] = TAG_LINES.exec(output) ?? [];
    return { bot, web };
};

const tagsAfter = async (files: Files): Promise<Tags> => {
    await commitFiles(folder, "change", files);
    return tags();
};

const allowedPaths = (): string[] => [...rules.matchAll(ALLOWED)].map(([, path]) => path!);

const asFile = (path: string): string => (/(src|migrations)$/.test(path) ? `${path}/file` : path);

const filesWith = (paths: string[], content: string): Files =>
    Object.fromEntries(paths.map((path) => [asFile(path), content]));

beforeEach(async () => {
    folder = await temporaryFolder();
    rules = await Bun.file(join(REPOSITORY, DOCKERIGNORE)).text();
    await newRepository(folder);
    await commitFiles(folder, "first", {
        ...filesWith([...allowedPaths(), "Dockerfile", "web/Dockerfile"], "first"),
        [DOCKERIGNORE]: rules,
        [API_DOCUMENT]: "{}",
    });
    before = await tags();
});

afterEach(async () => {
    await rm(folder, { recursive: true, force: true });
});

describe("image-tags.sh", () => {
    it("Should give each image a tag", () => {
        expect(before).toEqual({ bot: expect.any(String), web: expect.any(String) });
    });

    it("Should keep both tags when only docs and tests change", async () => {
        const after = await tagsAfter({
            "README.md": "x",
            "src/CLAUDE.md": "x",
            "web/src/a.md": "x",
            "test/a.ts": "x",
        });

        expect(after).toEqual(before);
    });

    it("Should give the same content the same tag again", async () => {
        await tagsAfter({ "src/file": "changed", "web/src/file": "changed" });

        const after = await tagsAfter({ "src/file": "first", "web/src/file": "first" });

        expect(after).toEqual(before);
    });

    it("Should change only the web tag with the API document", async () => {
        const after = await tagsAfter({ [API_DOCUMENT]: '{"paths":{}}' });

        expect(after.bot).toBe(before.bot);
        expect(after.web).not.toBe(before.web);
    });

    it("Should change only the web tag when Docker lets in one more web file", async () => {
        const after = await tagsAfter({ [DOCKERIGNORE]: `${rules}\n!web/public\n` });

        expect(after.bot).toBe(before.bot);
        expect(after.web).not.toBe(before.web);
    });

    it("Should fail when the API document is missing", async () => {
        await rm(join(folder, API_DOCUMENT));

        const attempt = $`bash ${TAGS_SCRIPT} ${API_DOCUMENT}`.cwd(folder).env(SANDBOX_ENV).quiet().text();

        await expect(attempt).rejects.toThrow();
    });

    it("Should change only one tag with every file that goes into an image", async () => {
        const paths = [...allowedPaths(), "Dockerfile", "web/Dockerfile"];

        const changes = await paths.reduce<Promise<string[][]>>(async (earlier, path) => {
            const done = await earlier;
            const last = await tags();
            const after = await tagsAfter(filesWith([path], "changed"));
            const changed = (["bot", "web"] as const).filter((app) => after[app] !== last[app]);
            return [...done, changed];
        }, Promise.resolve([]));

        expect(changes).toEqual(paths.map((path) => [path.startsWith(WEB_FOLDER) ? "web" : "bot"]));
    });
});
