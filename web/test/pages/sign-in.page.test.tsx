import { describe, expect, it } from "bun:test";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderApp } from "@/__builders__/render-app";
import { createFakeExternalNavigator } from "@/__fakes__/create-fake-external-navigator";
import { mockBotApiMock } from "@/__mocks__/mock-bot-api.mock";
import { mswServer } from "@/__setup__/msw-server";
import { AUTH_FAILURES } from "@/features/auth/__mocks__/auth-failures.mock";
import { createMockSession } from "@/shared/adapters/mock-bot-api/create-mock-session";
import type { MockSignIn } from "@/shared/adapters/mock-bot-api/create-mock-session";

const TRADES_PATH = "/accounts/9000003/trades";
const RETURN_TO_TRADES = `/sign-in?returnTo=${encodeURIComponent(TRADES_PATH)}`;
const FILTERED_TRADES = `${TRADES_PATH}?q=redline`;
const GOOGLE_BUTTON = { name: "Sign in with Google" };
const SESSION_REQUEST = "GET /auth/session";
const NOT_ANSWERING = "The bot isn't answering";
const MOVING_MEDIA = "(min-width: 961px) and (prefers-reduced-motion: no-preference)";

const renderSignIn = (path: string, signIn: MockSignIn = "signed-out") => {
    const externalNavigator = createFakeExternalNavigator();
    mswServer.use(...mockBotApiMock({ session: createMockSession(signIn) }));
    return { ...renderApp(path, { externalNavigator }), externalNavigator, user: userEvent.setup() };
};

const recordRequests = () => {
    const requests: Array<string> = [];
    const record = ({ request }: { request: Request }) =>
        requests.push(`${request.method} ${new URL(request.url).pathname}`);
    mswServer.events.on("request:start", record);
    return { requests, stop: () => mswServer.events.removeListener("request:start", record) };
};

describe("SignInPage", () => {
    it("Should show the app's name and the Google button, outside the app shell", async () => {
        renderSignIn("/sign-in");

        expect(await screen.findByRole("button", GOOGLE_BUTTON)).toBeEnabled();
        expect(screen.getByRole("heading", { name: "Sign in to bot-cs" })).toBeInTheDocument();
        expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
    });

    it("Should show the app's logo", async () => {
        renderSignIn("/sign-in");

        expect(await screen.findByRole("img", { name: "bot-cs" })).toBeInTheDocument();
    });

    it("Should show the skins beside the form, moving only on large screens and where motion is welcome", async () => {
        renderSignIn("/sign-in");

        await screen.findByRole("button", GOOGLE_BUTTON);

        expect(document.querySelector("video source")).toHaveAttribute("media", MOVING_MEDIA);
        expect(document.querySelector("video")?.previousElementSibling).toHaveAttribute("loading", "lazy");
    });

    it("Should ask the bot only for the session", async () => {
        const { requests, stop } = recordRequests();
        renderSignIn("/sign-in");

        await screen.findByRole("button", GOOGLE_BUTTON);

        stop();
        expect(requests).toEqual([SESSION_REQUEST]);
    });

    it("Should go to Google and ask to come back to the same page", async () => {
        const { user, externalNavigator } = renderSignIn(RETURN_TO_TRADES);

        await user.click(await screen.findByRole("button", GOOGLE_BUTTON));

        await waitFor(() => expect(externalNavigator.visited).toEqual([TRADES_PATH]));
    });

    it("Should never ask to come back to another site", async () => {
        const { user, externalNavigator } = renderSignIn("/sign-in?returnTo=//evil.example");

        await user.click(await screen.findByRole("button", GOOGLE_BUTTON));

        await waitFor(() => expect(externalNavigator.visited).toEqual(["/"]));
    });

    it("Should say that Google is opening and ignore more clicks", async () => {
        const { user, externalNavigator } = renderSignIn("/sign-in");
        const button = await screen.findByRole("button", GOOGLE_BUTTON);
        await user.click(button);
        await waitFor(() => expect(externalNavigator.visited).toHaveLength(1));

        await user.click(button);

        expect(screen.getByRole("status")).toHaveTextContent("Opening Google");
        expect(button).toHaveAttribute("aria-disabled", "true");
        expect(externalNavigator.visited).toHaveLength(1);
    });

    it("Should be ready again when the person comes back from Google", async () => {
        const { user, externalNavigator } = renderSignIn("/sign-in");
        const button = await screen.findByRole("button", GOOGLE_BUTTON);
        await user.click(button);
        await waitFor(() => expect(externalNavigator.visited).toHaveLength(1));

        externalNavigator.comeBack();

        await waitFor(() => expect(button).toHaveAttribute("aria-disabled", "false"));
    });

    it("Should send who is already signed in to the page they wanted, never showing the button", async () => {
        renderSignIn(RETURN_TO_TRADES, "signed-in");
        const buttonBefore = screen.queryByRole("button", GOOGLE_BUTTON);

        expect(await screen.findByRole("heading", { name: "Trades" })).toBeInTheDocument();
        expect(buttonBefore).not.toBeInTheDocument();
    });

    it("Should keep the filters of the page the person comes back to", async () => {
        const { router } = renderSignIn(`/sign-in?returnTo=${encodeURIComponent(FILTERED_TRADES)}`, "signed-in");

        await screen.findByRole("heading", { name: "Trades" });

        expect(router.state.location.href).toBe(FILTERED_TRADES);
    });

    it.each([
        ["account_not_allowed", "This Google account can't open the app"],
        ["access_denied", "Sign-in was cancelled"],
        ["state_mismatch", "Sign-in didn't finish"],
        ["unavailable", NOT_ANSWERING],
    ])("Should explain the error %s and let the person try again", async (error, message) => {
        renderSignIn(`${RETURN_TO_TRADES}&error=${error}`);

        expect(await screen.findByRole("alert")).toHaveTextContent(message);
        expect(screen.getByRole("button", GOOGLE_BUTTON)).toBeEnabled();
    });

    it("Should come back refused when Google's account isn't allowed", async () => {
        const { user, externalNavigator } = renderSignIn(RETURN_TO_TRADES, "refused");

        await user.click(await screen.findByRole("button", GOOGLE_BUTTON));

        await waitFor(() =>
            expect(externalNavigator.visited).toEqual([`${RETURN_TO_TRADES}&error=account_not_allowed`]),
        );
    });

    it("Should say that the bot isn't answering when the page opens", async () => {
        mswServer.use(AUTH_FAILURES.sessionUnreachable());

        renderApp("/sign-in");

        expect(await screen.findByRole("alert")).toHaveTextContent(NOT_ANSWERING);
    });

    it.each([
        ["the bot stops answering", AUTH_FAILURES.signInUnreachable, NOT_ANSWERING],
        ["there were too many tries", AUTH_FAILURES.signInTooOften, "Too many tries in a row"],
    ])("Should explain when %s after the click", async (_reason, failure, message) => {
        const { user } = renderSignIn("/sign-in");
        mswServer.use(failure());

        await user.click(await screen.findByRole("button", GOOGLE_BUTTON));

        expect(await screen.findByRole("alert")).toHaveTextContent(message);
    });
});
