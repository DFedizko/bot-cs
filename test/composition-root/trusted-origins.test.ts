import type { Container } from "inversify";
import { PUBLIC_ORIGIN } from "@/__builders__/auth-env.builder";
import { testContainer } from "@/__builders__/test-container.builder";
import { AuthBrowser } from "@/packages/external/auth/__builders__/auth-browser.builder";
import { HTTP_SERVER } from "@/packages/external/di/packages.identifiers";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";

const CHANGE_PATH = "/accounts/1/wanted-items/unknown";
const BOT_PORT = 3000;
const DOCS_ORIGIN = `http://localhost:${BOT_PORT}`;

let container: Container;

describe("Trusted origins", () => {
    afterEach(async () => {
        await container.get(HTTP_SERVER).close();
    });

    it.each([
        ["accept", "the app", "production", PUBLIC_ORIGIN, HttpStatus.NOT_FOUND],
        ["refuse", "the bot's own address", "production", DOCS_ORIGIN, HttpStatus.FORBIDDEN],
        ["accept", "the API docs", "development", DOCS_ORIGIN, HttpStatus.NOT_FOUND],
    ] as const)("Should %s a change sent from %s in %s", async (_verb, _sender, nodeEnv, origin, status) => {
        container = testContainer(nodeEnv, undefined, { HTTP_PORT: BOT_PORT });
        const browser = await AuthBrowser.open(container);

        const response = await browser.send(CHANGE_PATH, { method: "DELETE", headers: { origin } });

        expect(response.status).toBe(status);
    });
});
