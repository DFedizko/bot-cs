import { useState } from "react";
import type { ReactNode } from "react";
import {
    ActivityStreamProvider,
    BiddingPauseHttpService,
    BiddingPauseServiceProvider,
    BrowserPageClock,
    BrowserPageVisibility,
    EventSourceActivityStream,
    PageClockProvider,
    PageVisibilityProvider,
    WatchedItemsHttpService,
    WatchedItemsServiceProvider,
} from "@/features/auctions";
import type { PageClock, PageVisibility } from "@/features/auctions";
import type { HttpClient } from "@/shared/lib/http/http-client";

export type AuctionsDependencies = {
    botApiUrl: string;
    pageClock?: PageClock;
    pageVisibility?: PageVisibility;
    openActivitySource?: (url: string) => EventSource;
};

type AuctionsProvidersProps = AuctionsDependencies & { httpClient: HttpClient; children: ReactNode };

const browserPageClock = new BrowserPageClock();
const browserPageVisibility = new BrowserPageVisibility();

export function AuctionsProviders({
    botApiUrl,
    httpClient,
    pageClock = browserPageClock,
    pageVisibility = browserPageVisibility,
    openActivitySource,
    children,
}: AuctionsProvidersProps) {
    const [watchedItemsService] = useState(() => new WatchedItemsHttpService(httpClient));
    const [biddingPauseService] = useState(() => new BiddingPauseHttpService(httpClient));
    const [activityStream] = useState(
        () =>
            new EventSourceActivityStream(botApiUrl, {
                http: httpClient,
                clock: pageClock,
                openSource: openActivitySource,
            }),
    );
    return (
        <PageClockProvider value={pageClock}>
            <PageVisibilityProvider value={pageVisibility}>
                <WatchedItemsServiceProvider value={watchedItemsService}>
                    <BiddingPauseServiceProvider value={biddingPauseService}>
                        <ActivityStreamProvider value={activityStream}>{children}</ActivityStreamProvider>
                    </BiddingPauseServiceProvider>
                </WatchedItemsServiceProvider>
            </PageVisibilityProvider>
        </PageClockProvider>
    );
}
