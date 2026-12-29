import { QueryClient, QueryClientProvider, useInfiniteQuery } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { useState } from "react";
import { TEST_QUERY_OPTIONS } from "@/__builders__/test-query-options";
import { useInfiniteStart } from "@/shared/hooks/useInfiniteStart";
import { useVirtualizedInfiniteScroll } from "@/shared/hooks/useVirtualizedInfiniteScroll";
import type { InfinitePage } from "@/shared/lib/infinite-scroll/infinite-page";
import { infinitePageOptions } from "@/shared/lib/infinite-scroll/infinite-page-options";

const ROW_HEIGHT = 64;
const TALL_ROW_HEIGHT = 88;
const OVERSCAN = 4;
const MAX_PAGES = 4;
const FIRST_KEY = "first";
const SECOND_KEY = "second";

type ScrollingListProps = { fetchPage: (page: number, key: string) => Promise<InfinitePage<string>> };

function ScrollingList({ fetchPage }: ScrollingListProps) {
    const [resetKey, setResetKey] = useState(FIRST_KEY);
    const [rowHeight, setRowHeight] = useState(ROW_HEIGHT);
    const { start, jumpTo } = useInfiniteStart(resetKey);
    const pages = useInfiniteQuery({
        queryKey: ["rows", resetKey, start.page, start.jump],
        queryFn: ({ pageParam }) => fetchPage(pageParam, resetKey),
        ...infinitePageOptions<string>(start, MAX_PAGES),
    });
    const { listRef, moveActiveRow, activateRow, activeIndex, rows, total, totalSize, retryFailedPage } =
        useVirtualizedInfiniteScroll({
            pages,
            resetKey,
            jumpTo,
            rowHeight,
            overscan: OVERSCAN,
        });
    return (
        <>
            <button type="button" onClick={() => setResetKey(SECOND_KEY)}>
                Reset
            </button>
            <button type="button" onClick={() => setResetKey(FIRST_KEY)}>
                Back
            </button>
            <button type="button" onClick={() => setRowHeight(TALL_ROW_HEIGHT)}>
                Taller rows
            </button>
            <output>{total}</output>
            <ul role="listbox" tabIndex={0} ref={listRef} onKeyDown={moveActiveRow}>
                <li role="presentation" style={{ height: totalSize }} />
                {rows.map(({ index, item, failed }) =>
                    failed ? (
                        <li key={index} role="alert" data-row={index}>
                            Could not load
                            <button type="button" onClick={retryFailedPage}>
                                Retry
                            </button>
                        </li>
                    ) : item === null ? (
                        <li key={index} data-testid="loading-row" />
                    ) : (
                        <li
                            key={item}
                            role="option"
                            aria-selected={index === activeIndex}
                            aria-posinset={index + 1}
                            onMouseMove={() => activateRow(index)}
                        >
                            {item}
                        </li>
                    ),
                )}
            </ul>
        </>
    );
}

export function renderScrollingList(fetchPage: ScrollingListProps["fetchPage"]) {
    const queryClient = new QueryClient({ defaultOptions: TEST_QUERY_OPTIONS });
    return render(
        <QueryClientProvider client={queryClient}>
            <ScrollingList fetchPage={fetchPage} />
        </QueryClientProvider>,
    );
}
