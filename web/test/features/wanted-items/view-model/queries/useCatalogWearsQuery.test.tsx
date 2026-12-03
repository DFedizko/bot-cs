import { describe, expect, it } from "bun:test";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { TEST_BOT_API_URL } from "@/__builders__/test-bot-api-url";
import { mockBotApiMock } from "@/__mocks__/mock-bot-api.mock";
import { mswServer } from "@/__setup__/msw-server";
import { HttpClientAxiosAdapter } from "@/shared/adapters/axios/http-client.axios-adapter";
import { CatalogHttpService } from "@/features/wanted-items/view-model/adapters/catalog.http-service";
import { catalogWearsKey } from "@/features/wanted-items/view-model/queries/catalog-wears-key";
import { useCatalogWearsQuery } from "@/features/wanted-items/view-model/queries/useCatalogWearsQuery";

const FADE_MW = "★ Karambit | Fade (Minimal Wear)";
const WEARS_PATH = "/catalog/items/wears";
const CLIENT_GC_TIME = 1234;

const service = () => new CatalogHttpService(new HttpClientAxiosAdapter(TEST_BOT_API_URL));

const countWearsRequests = () => {
    const requests: Array<string> = [];
    mswServer.events.on("request:start", ({ request }) => {
        if (new URL(request.url).pathname === WEARS_PATH) requests.push(request.url);
    });
    return requests;
};

const renderWears = async (queryClient: QueryClient) => {
    const wrapper = ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const rendered = renderHook(() => useCatalogWearsQuery(service(), FADE_MW), { wrapper });
    await waitFor(() => expect(rendered.result.current.isSuccess).toBe(true));
    return rendered;
};

describe("useCatalogWearsQuery", () => {
    it("Should never treat a picked item's wears as stale", async () => {
        mswServer.use(...mockBotApiMock());

        const rendered = await renderWears(new QueryClient());

        expect(rendered.result.current.isStale).toBe(false);
    });

    it("Should not ask the catalog again when the dialog opens again", async () => {
        mswServer.use(...mockBotApiMock());
        const queryClient = new QueryClient();
        const requests = countWearsRequests();
        (await renderWears(queryClient)).unmount();

        await renderWears(queryClient);

        expect(requests).toHaveLength(1);
        mswServer.events.removeAllListeners();
    });

    it("Should keep the client's cache time, so unused wears still leave the cache", async () => {
        mswServer.use(...mockBotApiMock());
        const queryClient = new QueryClient({ defaultOptions: { queries: { gcTime: CLIENT_GC_TIME } } });

        await renderWears(queryClient);

        expect(queryClient.getQueryCache().find({ queryKey: catalogWearsKey(FADE_MW) })?.gcTime).toBe(CLIENT_GC_TIME);
    });
});
