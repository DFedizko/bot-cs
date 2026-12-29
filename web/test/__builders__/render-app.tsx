import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory } from "@tanstack/react-router";
import { render } from "@testing-library/react";
import { createFakeClock } from "@/__fakes__/create-fake-clock";
import { createFakeExternalNavigator } from "@/__fakes__/create-fake-external-navigator";
import { createFakeShortcutPlatform } from "@/__fakes__/create-fake-shortcut-platform";
import { createFakeUserCalendar } from "@/__fakes__/create-fake-user-calendar";
import { App } from "@/app/app";
import { createAppRouter } from "@/shared/adapters/create-app-router";
import { HttpClientAxiosAdapter } from "@/shared/adapters/axios/http-client.axios-adapter";
import type { TestAppOptions } from "./test-app-options";
import { TEST_BOT_API_URL } from "./test-bot-api-url";
import { TEST_QUERY_OPTIONS } from "./test-query-options";

export function renderApp(
    path: string,
    {
        shortcutModifier,
        calendar,
        clock = createFakeClock(),
        externalNavigator = createFakeExternalNavigator(),
        ...auctions
    }: TestAppOptions = {},
) {
    const queryClient = new QueryClient({ defaultOptions: TEST_QUERY_OPTIONS });
    const httpClient = new HttpClientAxiosAdapter(TEST_BOT_API_URL);
    const history = createMemoryHistory({ initialEntries: [path] });
    const router = createAppRouter({ queryClient, history });
    const shortcutPlatform = createFakeShortcutPlatform(shortcutModifier);
    const userCalendar = createFakeUserCalendar(calendar);
    return {
        ...render(
            <App
                router={router}
                queryClient={queryClient}
                httpClient={httpClient}
                shortcutPlatform={shortcutPlatform}
                userCalendar={userCalendar}
                clock={clock}
                externalNavigator={externalNavigator}
                botApiUrl={TEST_BOT_API_URL}
                {...auctions}
            />,
        ),
        router,
        queryClient,
    };
}
