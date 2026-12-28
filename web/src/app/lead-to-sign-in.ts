import type { QueryClient } from "@tanstack/react-query";
import type { createAppRouter } from "@/shared/adapters/create-app-router";

type AppRouter = ReturnType<typeof createAppRouter>;

const SIGN_IN_ROUTE = "/sign-in";

export async function leadToSignIn(router: AppRouter, queryClient: QueryClient) {
    const { pathname, href } = router.history.location;
    if (pathname === SIGN_IN_ROUTE) return;
    await router.navigate({ to: SIGN_IN_ROUTE, search: { returnTo: href }, replace: true });
    queryClient.removeQueries({ type: "inactive" });
}
