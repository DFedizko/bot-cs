import { act, screen, within } from "@testing-library/react";
import type { RequestHandler } from "msw";
import { renderApp } from "@/__builders__/render-app";
import { mockBotApiMock } from "@/__mocks__/mock-bot-api.mock";
import { mswServer } from "@/__setup__/msw-server";
import { presentStateBuilder } from "@/features/auctions/__builders__/present-state.builder";
import { FakeEventSource } from "@/features/auctions/__fakes__/fake-event-source";
import { FakePageClock } from "@/features/auctions/__fakes__/fake-page-clock";
import { FakePageVisibility } from "@/features/auctions/__fakes__/fake-page-visibility";
import type { ActivityEntry } from "@/features/auctions/model/activity/activity-entry";
import type { PresentState } from "@/features/auctions/model/activity/present-state";
import type { MockBotApiData } from "@/shared/adapters/mock-bot-api/create-mock-bot-api-handlers";

export const AUCTIONS_PATH = "/accounts/9000003/auctions";
const ONE_FRAME = 20;
const STEP_MS = 500;
const MOST_STEPS = 20;

export const cardOf = (name: string) => within(screen.getByRole("article", { name }));
export const cardNames = () =>
    screen.queryAllByRole("article").map((card) => card.getAttribute("aria-label") ?? card.textContent);

export async function renderAuctions(data: MockBotApiData = {}, handlers: ReadonlyArray<RequestHandler> = []) {
    mswServer.use(...handlers, ...mockBotApiMock(data));
    const sources: Array<FakeEventSource> = [];
    const clock = new FakePageClock();
    const visibility = new FakePageVisibility();
    const openActivitySource = (url: string) => {
        const source = new FakeEventSource(url);
        sources.push(source);
        return source as unknown as EventSource;
    };
    const app = renderApp(AUCTIONS_PATH, { openActivitySource, pageClock: clock, pageVisibility: visibility });
    await screen.findByRole("region", { name: "Auctions" });
    const latestSource = () => sources[sources.length - 1];
    const advance = (ms: number) => {
        const steps = Math.max(1, Math.min(MOST_STEPS, Math.ceil(ms / STEP_MS)));
        Array.from({ length: steps }).forEach(() => act(() => clock.advance(ms / steps)));
    };
    const present = (overrides: Partial<PresentState> = {}) => {
        act(() => {
            latestSource().open();
            latestSource().send({ name: "state", data: presentStateBuilder(overrides) });
        });
        advance(ONE_FRAME);
    };
    const counter = { sent: 0 };
    const send = (entry: ActivityEntry) => {
        counter.sent += 1;
        latestSource().send({ id: `run-${counter.sent}`, name: entry.kind, data: entry });
    };
    const tell = (...entries: Array<ActivityEntry>) => {
        act(() => entries.forEach(send));
        advance(ONE_FRAME);
    };
    return { ...app, sources, clock, visibility, advance, present, tell, latestSource };
}
