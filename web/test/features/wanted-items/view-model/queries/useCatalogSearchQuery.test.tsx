import { describe, expect, it } from "bun:test";
import { act, renderHook, waitFor } from "@testing-library/react";
import { createAppWrapper } from "@/__builders__/create-app-wrapper";
import { TEST_BOT_API_URL } from "@/__builders__/test-bot-api-url";
import { mockBotApiMock } from "@/__mocks__/mock-bot-api.mock";
import { mswServer } from "@/__setup__/msw-server";
import { HttpClientAxiosAdapter } from "@/shared/adapters/axios/http-client.axios-adapter";
import { CatalogHttpService } from "@/features/wanted-items/view-model/adapters/catalog.http-service";
import { useCatalogSearchQuery } from "@/features/wanted-items/view-model/queries/useCatalogSearchQuery";

const QUERY = "awp";
const FIRST_PAGE = 1;
const MIDDLE_PAGE = 3;
const NO_JUMP = 0;

const service = () => new CatalogHttpService(new HttpClientAxiosAdapter(TEST_BOT_API_URL));

const renderQuery = async (startPage = FIRST_PAGE) => {
    const start = { page: startPage, jump: NO_JUMP };
    mswServer.use(...mockBotApiMock());
    const rendered = renderHook(() => ({ ...useCatalogSearchQuery(service(), QUERY, start) }), {
        wrapper: createAppWrapper(),
    });
    await waitFor(() => expect(rendered.result.current.isSuccess).toBe(true));
    return rendered;
};

const keptPages = (rendered: Awaited<ReturnType<typeof renderQuery>>) =>
    rendered.result.current.data?.pages.map(({ page }) => page);

const fetchNext = async (rendered: Awaited<ReturnType<typeof renderQuery>>) => {
    await act(() => rendered.result.current.fetchNextPage());
    await waitFor(() => expect(rendered.result.current.isFetching).toBe(false));
};

describe("useCatalogSearchQuery", () => {
    it("Should search the first page of the text", async () => {
        const rendered = await renderQuery();

        expect(keptPages(rendered)).toEqual([FIRST_PAGE]);
    });

    it("Should start on the asked page", async () => {
        const rendered = await renderQuery(MIDDLE_PAGE);

        expect(keptPages(rendered)).toEqual([MIDDLE_PAGE]);
    });

    it("Should tell how many items match", async () => {
        const rendered = await renderQuery();

        expect(rendered.result.current.data?.pages[0]?.total).toBeGreaterThan(CatalogHttpService.PAGE_SIZE);
    });

    it("Should add the next page after the kept ones", async () => {
        const rendered = await renderQuery();

        await fetchNext(rendered);

        await waitFor(() => expect(keptPages(rendered)).toEqual([1, 2]));
    });

    it("Should add the previous page before the kept ones", async () => {
        const rendered = await renderQuery(MIDDLE_PAGE);

        await act(() => rendered.result.current.fetchPreviousPage());

        await waitFor(() => expect(keptPages(rendered)).toEqual([2, 3]));
    });

    it("Should have no page before the first", async () => {
        const rendered = await renderQuery();

        expect(rendered.result.current.hasPreviousPage).toBe(false);
    });

    it("Should drop the farthest page once it keeps the most pages", async () => {
        const rendered = await renderQuery();
        await fetchNext(rendered);
        await fetchNext(rendered);
        await fetchNext(rendered);

        await fetchNext(rendered);

        await waitFor(() => expect(keptPages(rendered)).toEqual([2, 3, 4, 5]));
    });

    it("Should fetch a dropped page again when going back", async () => {
        const rendered = await renderQuery();
        await fetchNext(rendered);
        await fetchNext(rendered);
        await fetchNext(rendered);
        await fetchNext(rendered);

        await act(() => rendered.result.current.fetchPreviousPage());

        await waitFor(() => expect(keptPages(rendered)).toEqual([1, 2, 3, 4]));
    });
});
