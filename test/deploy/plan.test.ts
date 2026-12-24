import { rm } from "node:fs/promises";
import { join } from "node:path";
import { $ } from "bun";
import {
    commitFiles,
    newRepository,
    REPOSITORY,
    SANDBOX_ENV,
    temporaryFolder,
    writeFiles,
} from "./__builders__/git-sandbox.builder";
import { composeFile, NEW_BOT, NEW_WEB, OLD_BOT, OLD_WEB } from "./__builders__/server-sandbox.builder";

const PLAN_SCRIPT = join(REPOSITORY, "deploy", "plan.sh");
const COMPOSE_FILE = "compose.production.yaml";
const OUTPUT = "output";
const SUMMARY = "summary";
const NOTHING_DEPLOYED: string[] = [];
const OFFER_WITH_RESTART = "deploy=true\npromise=restart-bot\n";
const OFFER_WITHOUT_RESTART = "deploy=true\npromise=keep-bot\n";
const NO_OFFER = "deploy=false\npromise=keep-bot\n";
const BOT_RESTARTS = "**The bot will restart.**";
const BOT_STAYS = "The bot will **not** restart.";

type Plan = { output: string; summary: string };

let folder: string;
let deployed: string;

const plan = async (botTag: string, webTag: string, onServer: string[]): Promise<Plan> => {
    const env = {
        ...SANDBOX_ENV,
        FAKE_STATE: folder,
        GITHUB_OUTPUT: join(folder, OUTPUT),
        GITHUB_STEP_SUMMARY: join(folder, SUMMARY),
    };
    await $`bash ${PLAN_SCRIPT} ${botTag} ${webTag} ${onServer}`.cwd(folder).env(env).quiet();
    return {
        output: await Bun.file(env.GITHUB_OUTPUT).text(),
        summary: await Bun.file(env.GITHUB_STEP_SUMMARY).text(),
    };
};

beforeEach(async () => {
    folder = await temporaryFolder();
    await newRepository(folder);
    deployed = await commitFiles(folder, "feat: first", { [COMPOSE_FILE]: composeFile("BOT_TAG", "WEB_TAG") });
});

afterEach(async () => {
    await rm(folder, { recursive: true, force: true });
});

describe("plan.sh", () => {
    it("Should offer a web-only deploy without a bot restart", async () => {
        await commitFiles(folder, "feat(web): button", { "web/a": "a" });

        const { output, summary } = await plan(OLD_BOT, NEW_WEB, [deployed, OLD_BOT, OLD_WEB]);

        expect(output).toBe(OFFER_WITHOUT_RESTART);
        expect(summary).toContain(BOT_STAYS);
        expect(summary).toContain("The web app will be replaced.");
        expect(summary).toContain("feat(web): button");
    });

    it("Should say that the bot will restart when its image changes", async () => {
        await commitFiles(folder, "fix: bid", { "src/a": "a" });

        const { output, summary } = await plan(NEW_BOT, OLD_WEB, [deployed, OLD_BOT, OLD_WEB]);

        expect(output).toBe(OFFER_WITH_RESTART);
        expect(summary).toContain(BOT_RESTARTS);
        expect(summary).toContain("The web app stays the same.");
    });

    it("Should say that the bot will restart when only its compose service changes", async () => {
        await commitFiles(folder, "build: memory", { [COMPOSE_FILE]: composeFile("BOT_TAG", "WEB_TAG", "2g") });

        const { output } = await plan(OLD_BOT, OLD_WEB, [deployed, OLD_BOT, OLD_WEB]);

        expect(output).toBe(OFFER_WITH_RESTART);
    });

    it("Should offer nothing when only docs changed", async () => {
        await commitFiles(folder, "docs: readme", { "README.md": "a" });

        const { output, summary } = await plan(OLD_BOT, OLD_WEB, [deployed, OLD_BOT, OLD_WEB]);

        expect(output).toBe(NO_OFFER);
        expect(summary).toContain("Nothing to deploy");
    });

    it("Should still offer an undeployed bot change after a docs commit", async () => {
        await commitFiles(folder, "fix: bid", { "src/a": "a" });
        await commitFiles(folder, "docs: readme", { "README.md": "a" });

        const { output, summary } = await plan(NEW_BOT, OLD_WEB, [deployed, OLD_BOT, OLD_WEB]);

        expect(output).toBe(OFFER_WITH_RESTART);
        expect(summary).toContain("fix: bid");
        expect(summary).toContain("docs: readme");
        expect(summary).not.toContain("feat: first");
    });

    it("Should offer everything when GitHub never deployed", async () => {
        const { output, summary } = await plan(NEW_BOT, NEW_WEB, NOTHING_DEPLOYED);

        expect(output).toBe(OFFER_WITH_RESTART);
        expect(summary).toContain("first deploy");
    });

    it("Should fail instead of offering nothing when Docker fails", async () => {
        await writeFiles(folder, { broken: "" });

        const attempt = plan(NEW_BOT, NEW_WEB, [deployed, OLD_BOT, OLD_WEB]);

        await expect(attempt).rejects.toThrow();
    });

    it("Should show a commit title as plain text", async () => {
        await commitFiles(folder, "fix: ``` <img src=x>", { "web/a": "a" });

        const { summary } = await plan(OLD_BOT, NEW_WEB, [deployed, OLD_BOT, OLD_WEB]);

        expect(summary).toMatch(/^ {4}[0-9a-f]+ fix: ``` <img src=x>$/m);
    });
});
