import { rm } from "node:fs/promises";
import {
    BOT_REPOSITORY,
    BOT_SECRET,
    createHistory,
    NEW_BOT,
    NEW_WEB,
    OLD_BOT,
    OLD_WEB,
    ServerSandbox,
    WEB_REPOSITORY,
} from "./__builders__/server-sandbox.builder";
import type { History } from "./__builders__/server-sandbox.builder";

const SUCCESS = 0;
const FAILURE = 1;
const RESTART = "restart-bot";
const KEEP = "keep-bot";
const FIRST_TAG_LENGTH = 8;
const PRESENT = "";
const SLOW_START = "0.4";
const POLL_MS = 20;

let history: History;
let server: ServerSandbox;

const envOf = (commit: string, bot: string, web: string): string =>
    `DEPLOYED_COMMIT=${commit}\nBOT_TAG=${bot}\nWEB_TAG=${web}\n`;

const order = (commit: string, bot: string, web: string, promise: string): string =>
    `deploy ${commit} ${bot} ${web} ${promise}`;

const waitForStart = async (): Promise<void> => {
    if ((await server.fakeState("calls")).includes(" up ")) return;
    await Bun.sleep(POLL_MS);
    return waitForStart();
};

beforeAll(async () => {
    history = await createHistory();
});

afterAll(async () => {
    await rm(history.root, { recursive: true, force: true });
});

beforeEach(async () => {
    server = await ServerSandbox.copyOf(history, envOf(history.deployed, OLD_BOT, OLD_WEB));
});

afterEach(async () => {
    await rm(server.folder, { recursive: true, force: true });
});

describe("deploy.sh", () => {
    describe("A good deploy", () => {
        it("Should run both new images and record them", async () => {
            const { exitCode } = await server.deploy(order(history.next, NEW_BOT, NEW_WEB, RESTART));

            expect(exitCode).toBe(SUCCESS);
            expect(await server.fakeState("running-bot")).toContain(NEW_BOT);
            expect(await server.fakeState("running-web")).toContain(NEW_WEB);
            expect(await server.serverFile(".env")).toBe(envOf(history.next, NEW_BOT, NEW_WEB));
            expect(await server.checkedOut()).toBe(history.next);
        });

        it("Should leave the bot alone when only the web app changes", async () => {
            const { exitCode } = await server.deploy(order(history.next, OLD_BOT, NEW_WEB, KEEP));

            expect(exitCode).toBe(SUCCESS);
            expect(await server.fakeState("started")).toBe("web\n");
        });

        it("Should restart the bot when only its compose service changes", async () => {
            const { exitCode } = await server.deploy(order(history.bigger, OLD_BOT, OLD_WEB, RESTART));

            expect(exitCode).toBe(SUCCESS);
            expect(await server.fakeState("started")).toBe("bot\n");
        });

        it("Should start nothing when the same version is already deployed", async () => {
            const { exitCode } = await server.deploy(order(history.deployed, OLD_BOT, OLD_WEB, KEEP));

            expect(exitCode).toBe(SUCCESS);
            expect(await server.fakeState("started")).toBe("");
        });

        it("Should keep the bot's secrets, data and logs as they are", async () => {
            await server.deploy(order(history.next, NEW_BOT, NEW_WEB, RESTART));

            expect(await server.serverFile("bot.env")).toBe(BOT_SECRET);
            expect(await server.serverFile("data/bot.sqlite")).toBe("trades");
            expect(await server.serverFile("logs/bot.log")).toBe("log");
        });

        it("Should remove only older images of the app that changed", async () => {
            const images = ["old", OLD_BOT, NEW_BOT].map((tag) => `${BOT_REPOSITORY}:${tag}`);
            await server.fake({ images: [...images, `${WEB_REPOSITORY}:old`, "openbot:old", ""].join("\n") });

            await server.deploy(order(history.next, NEW_BOT, OLD_WEB, RESTART));

            expect(await server.fakeState("removed")).toBe(`${BOT_REPOSITORY}:old\n`);
        });

        it("Should finish when the connection drops", async () => {
            await server.fake({ slowness: SLOW_START });
            const script = server.start(order(history.next, NEW_BOT, NEW_WEB, RESTART));
            await waitForStart();

            script.kill("SIGHUP");
            await script.exited;

            expect(await server.serverFile(".env")).toBe(envOf(history.next, NEW_BOT, NEW_WEB));
        });
    });

    describe("The first run, from IMAGE_TAG", () => {
        beforeEach(async () => {
            await rm(server.folder, { recursive: true, force: true });
            const tag = history.first.slice(0, FIRST_TAG_LENGTH);
            server = await ServerSandbox.copyOf(history, `IMAGE_TAG=${tag}\n`);
        });

        it("Should replace IMAGE_TAG with one tag for each app", async () => {
            const { exitCode } = await server.deploy(order(history.next, NEW_BOT, NEW_WEB, RESTART));

            expect(exitCode).toBe(SUCCESS);
            expect(await server.serverFile(".env")).toBe(envOf(history.next, NEW_BOT, NEW_WEB));
        });

        it("Should go back to the images built on the server", async () => {
            const tag = history.first.slice(0, FIRST_TAG_LENGTH);
            await server.fake({ unhealthy: NEW_BOT });

            const { exitCode } = await server.deploy(order(history.next, NEW_BOT, NEW_WEB, RESTART));

            expect(exitCode).toBe(FAILURE);
            expect(await server.fakeState("running-bot")).toContain(`${BOT_REPOSITORY}:${tag}`);
            expect(await server.fakeState("running-web")).toContain(`${WEB_REPOSITORY}:${tag}`);
            expect(await server.serverFile(".env")).toBe(`IMAGE_TAG=${tag}\n`);
            expect(await server.checkedOut()).toBe(history.first);
        });
    });

    describe("A deploy that isn't healthy", () => {
        it("Should go back to the previous version", async () => {
            await server.fake({ unhealthy: NEW_BOT });

            const { exitCode, output } = await server.deploy(order(history.next, NEW_BOT, NEW_WEB, RESTART));

            expect(exitCode).toBe(FAILURE);
            expect(output).toContain("Went back to the previous version");
            expect(await server.fakeState("running-bot")).toContain(OLD_BOT);
            expect(await server.serverFile(".env")).toBe(envOf(history.deployed, OLD_BOT, OLD_WEB));
            expect(await server.checkedOut()).toBe(history.deployed);
        });

        it("Should say so when the previous version isn't healthy either", async () => {
            await server.fake({ unhealthy: BOT_REPOSITORY });

            const { exitCode, output } = await server.deploy(order(history.next, NEW_BOT, NEW_WEB, RESTART));

            expect(exitCode).toBe(FAILURE);
            expect(output).toContain("The previous version is not healthy either");
        });

        it("Should fail when the web app doesn't answer", async () => {
            await server.fake({ "web-silent": PRESENT });

            const { exitCode } = await server.deploy(order(history.next, OLD_BOT, NEW_WEB, KEEP));

            expect(exitCode).toBe(FAILURE);
            expect(await server.fakeState("running-web")).toContain(OLD_WEB);
        });

        it("Should show what failed without secrets or account data", async () => {
            const key = "0123456789abcdef0123456789abcdef";
            const crash = { level: 50, event: "bot.crashed", balance: 98765, err: { message: `bad key ${key}` } };
            await server.fake({ unhealthy: NEW_BOT, logs: `${JSON.stringify(crash)}\nheaders: ${key}\n` });

            const { output } = await server.deploy(order(history.next, NEW_BOT, NEW_WEB, RESTART));

            expect(output).toContain("bot.crashed");
            expect(output).toContain("bad key ***");
            expect(output).not.toContain(key);
            expect(output).not.toContain("98765");
        });

        it("Should mask addresses, accounts and long numbers in the log lines", async () => {
            const message = "login of 76561198000000001 at http://user:short@10.20.30.40:80 for me@example.com failed";
            await server.fake({ unhealthy: NEW_BOT, logs: `${JSON.stringify({ err: { message } })}\n` });

            const { output } = await server.deploy(order(history.next, NEW_BOT, NEW_WEB, RESTART));

            expect(output).toContain("login of *** at *** for *** failed");
        });

        it("Should not go back when the web app was already silent and only the bot changed", async () => {
            await server.fake({ "web-silent": PRESENT });

            const { exitCode, output } = await server.deploy(order(history.next, NEW_BOT, OLD_WEB, RESTART));

            expect(exitCode).toBe(SUCCESS);
            expect(output).toContain("The web app doesn't answer");
            expect(await server.fakeState("started")).toBe("bot\n");
        });

        it("Should start nothing new when an image can't be pulled", async () => {
            await server.fake({ unreachable: PRESENT });

            const { exitCode, output } = await server.deploy(order(history.next, NEW_BOT, NEW_WEB, RESTART));

            expect(exitCode).toBe(FAILURE);
            expect(output).toContain("couldn't download the new images");
            expect(await server.fakeState("started")).toBe("");
            expect(await server.checkedOut()).toBe(history.deployed);
        });
    });

    describe("A refused deploy", () => {
        const expectRefusal = async (command: string, reason: string): Promise<void> => {
            const { exitCode, output } = await server.deploy(command);

            expect(exitCode).toBe(FAILURE);
            expect(output).toContain(reason);
            expect(await server.fakeState("started")).toBe("");
            expect(await server.serverFile(".env")).toBe(envOf(history.deployed, OLD_BOT, OLD_WEB));
        };

        it.each([
            ["nothing", () => ""],
            ["another command", () => "cat bot.env"],
            ["a short commit", () => order("d00b871e", NEW_BOT, NEW_WEB, RESTART)],
            ["a branch name", () => order("main", NEW_BOT, NEW_WEB, RESTART)],
            ["a command inside a tag", () => order(history.next, "$(touch hacked)", NEW_WEB, RESTART)],
            ["something after the order", () => `${order(history.next, NEW_BOT, NEW_WEB, RESTART)}; cat bot.env`],
            ["a second line", () => `${order(history.next, NEW_BOT, NEW_WEB, RESTART)}\ncat bot.env`],
            ["an unknown promise", () => order(history.next, NEW_BOT, NEW_WEB, "--force")],
        ])("Should refuse %s", (_name, command) => expectRefusal(command(), "Refused: expected"));

        it("Should refuse a commit that isn't in main", () =>
            expectRefusal(order(history.stray, NEW_BOT, NEW_WEB, RESTART), "is not in main"));

        it("Should refuse a commit older than the deployed one", () =>
            expectRefusal(order(history.first, NEW_BOT, NEW_WEB, RESTART), "is older than"));

        it("Should refuse to restart the bot when the summary said it wouldn't", () =>
            expectRefusal(order(history.next, NEW_BOT, NEW_WEB, KEEP), "would restart the bot"));

        it("Should change nothing when Docker can't compare the versions", async () => {
            await server.fake({ broken: PRESENT });

            const { exitCode } = await server.deploy(order(history.next, OLD_BOT, NEW_WEB, KEEP));

            expect(exitCode).toBe(FAILURE);
            expect(await server.checkedOut()).toBe(history.bigger);
            expect(await server.serverFile(".env")).toBe(envOf(history.deployed, OLD_BOT, OLD_WEB));
        });

        it("Should not show a line of bot.env that Docker can't read", async () => {
            await server.fake({ broken: "failed to read /opt/bot-cs/bot.env: line 2: unexpected 'half a secret'\n" });

            const { output } = await server.deploy(order(history.next, NEW_BOT, NEW_WEB, RESTART));

            expect(output).toContain("Docker can't read bot.env");
            expect(output).not.toContain("half a secret");
        });

        it("Should refuse a second deploy at the same time", async () => {
            await server.fake({ locked: PRESENT });

            await expectRefusal(order(history.next, NEW_BOT, NEW_WEB, RESTART), "another deploy is running");
        });
    });
});
