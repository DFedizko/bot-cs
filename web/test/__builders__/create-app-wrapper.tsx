import { QueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { createFakeShortcutPlatform } from "@/__fakes__/create-fake-shortcut-platform";
import { createFakeUserCalendar } from "@/__fakes__/create-fake-user-calendar";
import { AppProviders } from "@/app/app-providers";
import { HttpClientAxiosAdapter } from "@/shared/adapters/axios/http-client.axios-adapter";
import type { TestAppOptions } from "./test-app-options";
import { TEST_BOT_API_URL } from "./test-bot-api-url";
import { TEST_QUERY_OPTIONS } from "./test-query-options";

export function createAppWrapper({ shortcutModifier, calendar }: TestAppOptions = {}) {
    const queryClient = new QueryClient({ defaultOptions: TEST_QUERY_OPTIONS });
    const httpClient = new HttpClientAxiosAdapter(TEST_BOT_API_URL);
    const shortcutPlatform = createFakeShortcutPlatform(shortcutModifier);
    const userCalendar = createFakeUserCalendar(calendar);
    return ({ children }: { children: ReactNode }) => (
        <AppProviders
            queryClient={queryClient}
            httpClient={httpClient}
            shortcutPlatform={shortcutPlatform}
            userCalendar={userCalendar}
        >
            {children}
        </AppProviders>
    );
}
