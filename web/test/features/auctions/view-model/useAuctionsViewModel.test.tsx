import { describe, expect, it } from "bun:test";
import { act, renderHook } from "@testing-library/react";
import { createAppWrapper } from "@/__builders__/create-app-wrapper";
import { mockBotApiMock } from "@/__mocks__/mock-bot-api.mock";
import { mswServer } from "@/__setup__/msw-server";
import { decidedEntry, highestBidEntry, seenEntry } from "@/features/auctions/__builders__/activity-entries.builder";
import { presentStateBuilder } from "@/features/auctions/__builders__/present-state.builder";
import { FakeEventSource } from "@/features/auctions/__fakes__/fake-event-source";
import { FakePageClock } from "@/features/auctions/__fakes__/fake-page-clock";
import type { ActivityEntry } from "@/features/auctions/model/activity/activity-entry";
import { useAuctionsViewModel } from "@/features/auctions/view-model/useAuctionsViewModel";

const ACCOUNT_ID = "9000003";
const ONE_FRAME = 20;
const BURST = 300;
const FIRST = "700000001";
const SECOND = "700000002";

const renderViewModel = () => {
    mswServer.use(...mockBotApiMock());
    const source = new FakeEventSource("");
    const pageClock = new FakePageClock();
    const openActivitySource = () => source as unknown as EventSource;
    const renders = { count: 0 };
    const { result } = renderHook(
        () => {
            renders.count += 1;
            return useAuctionsViewModel(ACCOUNT_ID);
        },
        { wrapper: createAppWrapper({ pageClock, openActivitySource }) },
    );
    const tell = (entries: Array<ActivityEntry>, idPrefix: string) => {
        act(() =>
            entries.forEach((entry, index) =>
                source.send({ id: `${idPrefix}-${index}`, name: entry.kind, data: entry }),
            ),
        );
        act(() => pageClock.advance(ONE_FRAME));
    };
    act(() => source.send({ name: "state", data: presentStateBuilder() }));
    act(() => pageClock.advance(ONE_FRAME));
    return { result, renders, tell };
};

describe("useAuctionsViewModel", () => {
    it("Should apply a burst of hundreds of messages in one render", () => {
        const { result, renders, tell } = renderViewModel();
        const before = renders.count;

        tell(
            Array.from({ length: BURST }, () => seenEntry()),
            "burst",
        );

        expect(renders.count - before).toBe(1);
        expect(result.current.activity?.quiet.checkedItems).toBe(BURST * seenEntry().count);
    });

    it("Should leave the other skins untouched when one changes", () => {
        const { result, tell } = renderViewModel();
        tell([decidedEntry("approved"), decidedEntry("approved", { itemId: SECOND })], "match");
        const [first, second] = result.current.auctions;

        tell([highestBidEntry("leading", { itemId: FIRST })], "lead");

        expect(result.current.auctions[0].skin).not.toBe(first.skin);
        expect(result.current.auctions[1].skin).toBe(second.skin);
        expect(result.current.auctions[1].moment).toBe(second.moment);
    });
});
