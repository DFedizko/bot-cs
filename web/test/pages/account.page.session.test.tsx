import { describe, expect, it } from "bun:test";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderApp } from "@/__builders__/render-app";
import { mockBotApiMock } from "@/__mocks__/mock-bot-api.mock";
import { mswServer } from "@/__setup__/msw-server";
import { AUTH_FAILURES } from "@/features/auth/__mocks__/auth-failures.mock";
import { createMockSession } from "@/shared/adapters/mock-bot-api/create-mock-session";

const TRADES_PATH = "/accounts/6528461/trades";
const FILTERED_TRADES = `${TRADES_PATH}?q=redline`;
const GOOGLE_BUTTON = { name: "Sign in with Google" };
const SIGN_OUT = { name: "Sign out" };

const renderSignedIn = (path: string) => {
    const session = createMockSession();
    mswServer.use(...mockBotApiMock({ session }));
    return { ...renderApp(path), session, user: userEvent.setup() };
};

describe("AccountPage, session", () => {
    it.each([TRADES_PATH, FILTERED_TRADES])("Should lead from %s to the sign-in page and back", async (path) => {
        mswServer.use(...mockBotApiMock({ session: createMockSession("signed-out") }));

        const { router } = renderApp(path);

        expect(await screen.findByRole("button", GOOGLE_BUTTON)).toBeInTheDocument();
        expect(router.state.location.pathname).toBe("/sign-in");
        expect(router.state.location.search).toMatchObject({ returnTo: path });
    });

    it("Should lead from the home page to the sign-in page", async () => {
        mswServer.use(...mockBotApiMock({ session: createMockSession("signed-out") }));

        const { router } = renderApp("/");

        expect(await screen.findByRole("button", GOOGLE_BUTTON)).toBeInTheDocument();
        expect(router.state.location.href).toBe("/sign-in");
    });

    it("Should lead to the sign-in page when the session ends in the middle of the work", async () => {
        const { session, user } = renderSignedIn("/accounts/6528461/wanted-items");
        const [toggle] = await screen.findAllByRole("switch");
        session.change("signed-out");

        await user.click(toggle);

        expect(await screen.findByRole("button", GOOGLE_BUTTON)).toBeInTheDocument();
    });

    it("Should sign out from the sidebar", async () => {
        const { router, session, user } = renderSignedIn(TRADES_PATH);

        await user.click(await screen.findByRole("button", SIGN_OUT));

        expect(await screen.findByRole("button", GOOGLE_BUTTON)).toBeInTheDocument();
        expect(session.read()).toBe("signed-out");
        expect(router.state.location.href).toBe("/sign-in");
    });

    it("Should leave none of the account's data in memory after signing out", async () => {
        const { queryClient, user } = renderSignedIn(TRADES_PATH);
        await user.click(await screen.findByRole("button", SIGN_OUT));

        await screen.findByRole("button", GOOGLE_BUTTON);

        await waitFor(() => expect(queryClient.getQueriesData({ queryKey: ["accounts"] })).toEqual([]));
    });

    it("Should say when signing out failed and let the person try again", async () => {
        const { router, user } = renderSignedIn(TRADES_PATH);
        const signOut = await screen.findByRole("button", SIGN_OUT);
        mswServer.use(AUTH_FAILURES.signOutBroken());

        await user.click(signOut);

        expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't sign out");
        expect(screen.getByRole("button", { name: "Try to sign out again" })).toBeEnabled();
        expect(screen.getByRole("button", { name: "Try to sign out again" })).toHaveFocus();
        expect(router.state.location.pathname).toBe(TRADES_PATH);
    });
});
