import { cp, readFile } from "node:fs/promises";
import { join } from "node:path";
import {
    commitFiles,
    git,
    newRepository,
    REPOSITORY,
    SANDBOX_ENV,
    temporaryFolder,
    writeFiles,
} from "./git-sandbox.builder";
import type { Files } from "./git-sandbox.builder";

const DEPLOY_SCRIPT = join(REPOSITORY, "deploy", "deploy.sh");
const COMPOSE_FILE = "compose.production.yaml";
const ORIGIN = "origin";
const SERVER = "server";
const STATE = "state";
const ENCODING = "utf8";
const HASH_LENGTH = 40;

export const BOT_REPOSITORY = "ghcr.io/dfedizko/bot-cs-bot";
export const WEB_REPOSITORY = "ghcr.io/dfedizko/bot-cs-web";
export const OLD_BOT = "a".repeat(HASH_LENGTH);
export const NEW_BOT = "b".repeat(HASH_LENGTH);
export const OLD_WEB = "c".repeat(HASH_LENGTH);
export const NEW_WEB = "d".repeat(HASH_LENGTH);
export const BOT_SECRET = "CSGOEMPIRE_API_KEY=never-read-me";

export const composeFile = (botTag: string, webTag: string, botMemory = "1g"): string =>
    [
        "services:",
        "    bot:",
        `        image: ${BOT_REPOSITORY}:\${${botTag}}`,
        `        mem_limit: ${botMemory}`,
        "    web:",
        `        image: ${WEB_REPOSITORY}:\${${webTag}}`,
        "",
    ].join("\n");

export type History = { root: string; first: string; deployed: string; next: string; bigger: string; stray: string };

export type Outcome = { exitCode: number; output: string };

export const createHistory = async (): Promise<History> => {
    const root = await temporaryFolder();
    const origin = join(root, ORIGIN);
    await newRepository(origin);
    const first = await commitFiles(origin, "first", { [COMPOSE_FILE]: composeFile("IMAGE_TAG", "IMAGE_TAG") });
    const deployed = await commitFiles(origin, "split", { [COMPOSE_FILE]: composeFile("BOT_TAG", "WEB_TAG") });
    const next = await commitFiles(origin, "next", { "src/main.ts": "next" });
    const bigger = await commitFiles(origin, "bigger", { [COMPOSE_FILE]: composeFile("BOT_TAG", "WEB_TAG", "2g") });
    await git(origin, "checkout", "--quiet", "-b", "stray", next);
    const stray = await commitFiles(origin, "stray", { "src/main.ts": "stray" });
    await git(origin, "checkout", "--quiet", "main");
    await git(root, "clone", "--quiet", origin, SERVER);
    return { root, first, deployed, next, bigger, stray };
};

export class ServerSandbox {
    private constructor(private readonly root: string) {}

    static async copyOf(history: History, env: string): Promise<ServerSandbox> {
        const sandbox = new ServerSandbox(await temporaryFolder());
        await cp(history.root, sandbox.root, { recursive: true });
        await sandbox.place({ ".env": env, "bot.env": BOT_SECRET, "data/bot.sqlite": "trades", "logs/bot.log": "log" });
        await sandbox.fake({ slowness: "0", unhealthy: "nothing-is-unhealthy", images: "", logs: "", started: "" });
        return sandbox;
    }

    get folder(): string {
        return this.root;
    }

    fake(state: Files): Promise<void> {
        return writeFiles(join(this.root, STATE), state);
    }

    async deploy(command: string): Promise<Outcome> {
        const script = this.start(command);
        const [exitCode, output] = await Promise.all([script.exited, new Response(script.stdout).text()]);
        return { exitCode, output };
    }

    start(command: string) {
        return Bun.spawn(["bash", DEPLOY_SCRIPT, join(this.root, SERVER)], {
            cwd: this.root,
            env: { ...SANDBOX_ENV, FAKE_STATE: join(this.root, STATE), SSH_ORIGINAL_COMMAND: command },
            stdout: "pipe",
            stderr: "inherit",
        });
    }

    serverFile(path: string): Promise<string> {
        return readFile(join(this.root, SERVER, path), ENCODING);
    }

    async fakeState(name: string): Promise<string> {
        const file = Bun.file(join(this.root, STATE, name));
        return (await file.exists()) ? file.text() : "";
    }

    checkedOut(): Promise<string> {
        return git(join(this.root, SERVER), "rev-parse", "HEAD");
    }

    private place(files: Files): Promise<void> {
        return writeFiles(join(this.root, SERVER), files);
    }
}
