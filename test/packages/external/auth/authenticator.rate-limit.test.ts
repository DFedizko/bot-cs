import type { Container } from "inversify";
import { HTTP_SERVER } from "@/packages/external/di/packages.identifiers";
import { TOO_MANY_SIGN_INS } from "@/packages/infrastructure/auth/auth.route-docs";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { AuthBrowser, realSignInContainer } from "./__builders__/auth-browser.builder";

const ATTEMPTS_ALLOWED = 3;

let container: Container;

describe("Sign-in rate limit", () => {
    afterEach(async () => {
        await container.get(HTTP_SERVER).close();
    });

    it("Should refuse too many attempts in a row, with the documented error", async () => {
        container = realSignInContainer();
        const browser = await AuthBrowser.open(container);
        await Promise.all(Array.from({ length: ATTEMPTS_ALLOWED }, () => browser.startSignIn()));

        const response = await browser.startSignIn();

        expect(response.status).toBe(HttpStatus.TOO_MANY_REQUESTS);
        expect(await response.json()).toEqual(TOO_MANY_SIGN_INS.value);
    });
});
