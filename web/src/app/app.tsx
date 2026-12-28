import { RouterProvider } from "@tanstack/react-router";
import { useState } from "react";
import { Devtools } from "@/shared/adapters/devtools";
import type { createAppRouter } from "@/shared/adapters/create-app-router";
import { HttpClientAuthenticationDecorator } from "@/shared/adapters/http-client.authentication-decorator";
import { AppProviders } from "./app-providers";
import type { AppDependencies } from "./app-providers";
import { leadToSignIn } from "./lead-to-sign-in";

type AppProps = AppDependencies & {
    router: ReturnType<typeof createAppRouter>;
};

export function App({ router, httpClient, ...dependencies }: AppProps) {
    const [closedHttpClient] = useState(
        () =>
            new HttpClientAuthenticationDecorator(
                httpClient,
                () => void leadToSignIn(router, dependencies.queryClient),
            ),
    );
    return (
        <AppProviders {...dependencies} httpClient={closedHttpClient}>
            <RouterProvider router={router} />
            <Devtools router={router} />
        </AppProviders>
    );
}
