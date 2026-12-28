import type { Container } from "inversify";
import { AuthBrowser, realSignInContainer } from "@/packages/external/auth/__builders__/auth-browser.builder";
import { AuthenticatorFakeAdapter } from "@/packages/external/auth/authenticator.fake-adapter";
import { AUTHENTICATOR } from "@/packages/external/auth/auth.identifiers";
import { COMMAND_BUS, HTTP_ROUTE_CATALOG, HTTP_SERVER } from "@/packages/external/di/packages.identifiers";
import { testContainer } from "@/__builders__/test-container.builder";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";

const OPEN_IN_PRODUCTION = ["get /auth/callback/google", "get /health", "post /auth/sign-in"];
const OPEN_IN_DEVELOPMENT = [...OPEN_IN_PRODUCTION, "get /docs", "get /openapi.json"].sort();
const PATH_PARAM = /:\w+/g;
const ANY_VALUE = "1";
const NO_SESSION = null;
const OTHER_BETTER_AUTH_PATHS = [
    ["GET", "/auth/get-session"],
    ["GET", "/auth/list-sessions"],
    ["GET", "/auth/ok"],
    ["GET", "/auth/error"],
    ["GET", "/auth/callback/github"],
    ["POST", "/auth/callback/google"],
    ["POST", "/auth/sign-in/social"],
    ["POST", "/auth/sign-in/email"],
    ["POST", "/auth/sign-up/email"],
    ["POST", "/auth/update-user"],
    ["POST", "/auth/link-social"],
    ["POST", "/auth/get-access-token"],
    ["POST", "/bot-api/auth/sign-in/social"],
] as const;

let container: Container;
let browser: AuthBrowser;

const openRoutes = async (): Promise<string[]> => {
    const routes = container.get(HTTP_ROUTE_CATALOG).routes();
    const answers = await Promise.all(
        routes.map(async ({ method, path }) => {
            const url = path.replace(PATH_PARAM, ANY_VALUE);
            const { status } = await browser.send(url, { method: method.toUpperCase() });
            return { route: `${method} ${path}`, status };
        }),
    );
    return answers.filter(({ status }) => status !== HttpStatus.UNAUTHORIZED).map(({ route }) => route);
};

describe("Closed routes", () => {
    afterEach(async () => {
        await container.get(HTTP_SERVER).close();
    });

    it.each([
        ["production", OPEN_IN_PRODUCTION],
        ["development", OPEN_IN_DEVELOPMENT],
    ] as const)("Should answer 401 on every %s route but the open ones", async (nodeEnv, open) => {
        container = testContainer(nodeEnv);
        container.rebind(AUTHENTICATOR).toConstantValue(new AuthenticatorFakeAdapter(NO_SESSION));
        const dispatch = jest.spyOn(await container.getAsync(COMMAND_BUS), "dispatch");
        browser = await AuthBrowser.open(container);

        const found = await openRoutes();

        expect([found.sort(), dispatch.mock.calls]).toEqual([[...open], []]);
    });

    it.each(OTHER_BETTER_AUTH_PATHS)("Should not serve %s %s", async (method, path) => {
        container = realSignInContainer();
        browser = await AuthBrowser.open(container);

        const response = await browser.send(path, { method });

        expect(response.status).toBe(HttpStatus.NOT_FOUND);
    });
});
