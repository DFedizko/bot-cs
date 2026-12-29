import { beforeEach, describe, expect, it } from "bun:test";
import { waitFor } from "@testing-library/react";
import { HttpResponse, delay as waitWith, http } from "msw";
import { TEST_BOT_API_URL } from "@/__builders__/test-bot-api-url";
import { mswServer } from "@/__setup__/msw-server";
import { seenEntry } from "@/features/auctions/__builders__/activity-entries.builder";
import { FakeEventSource } from "@/features/auctions/__fakes__/fake-event-source";
import { FakePageClock } from "@/features/auctions/__fakes__/fake-page-clock";
import type { ActivityMessage } from "@/features/auctions/model/activity/activity-message";
import { ActivityConnection } from "@/features/auctions/view-model/adapters/activity-connection";
import { EventSourceActivityStream } from "@/features/auctions/view-model/adapters/event-source.activity-stream";
import { HttpClientAxiosAdapter } from "@/shared/adapters/axios/http-client.axios-adapter";

const ACCOUNT_ID = "9000003";
const SESSION_URL = `${TEST_BOT_API_URL}/auth/session`;
const OK = 200;
const UNAUTHENTICATED = 401;
const RETRY = ActivityConnection.FIRST_RETRY_MS;

let sources: Array<FakeEventSource>;
let clock: FakePageClock;
let messages: Array<ActivityMessage>;
let links: Array<string | number>;
let sessionChecks: number;

const answerSession = (status: number) =>
    mswServer.use(
        http.get(SESSION_URL, () => {
            sessionChecks += 1;
            return HttpResponse.json({ code: "ANY" }, { status });
        }),
    );

const watch = () => {
    const openSource = (url: string) => {
        const source = new FakeEventSource(url);
        sources.push(source);
        return source as unknown as EventSource;
    };
    const client = new HttpClientAxiosAdapter(TEST_BOT_API_URL);
    return new EventSourceActivityStream(TEST_BOT_API_URL, { http: client, clock, openSource }).watch(ACCOUNT_ID, {
        onMessage: (message) => messages.push(message),
        onOpen: () => links.push("open"),
        onLost: (attempt) => links.push(attempt),
    });
};

const waitForRetry = (delay: number) =>
    waitFor(() => {
        const opened = sources.length;
        clock.advance(delay);
        expect(sources.length).toBeGreaterThan(opened);
    });

describe("EventSourceActivityStream", () => {
    beforeEach(() => {
        sources = [];
        messages = [];
        links = [];
        sessionChecks = 0;
        clock = new FakePageClock();
    });

    it("Should open the account's stream in the person's time zone", () => {
        watch();

        expect(sources.map(({ url }) => url)).toEqual([
            `${TEST_BOT_API_URL}/accounts/${ACCOUNT_ID}/activity?timeZone=America%2FSao_Paulo`,
        ]);
    });

    it("Should tell each message it can read and skip a broken one", () => {
        watch();
        const [source] = sources;
        source.open();

        source.send({ id: "run-1", name: "seen", data: { broken: true } });
        source.send({ id: "run-2", name: "seen", data: seenEntry() });

        expect(messages).toEqual([{ name: "entry", entry: { ...seenEntry(), id: "run-2" } }]);
        expect(links).toEqual(["open"]);
    });

    it("Should leave a cut to the browser, which goes on from the last message", () => {
        watch();
        const [source] = sources;
        source.open();

        source.cut();
        source.open();

        expect(links).toEqual(["open", 1, "open"]);
        expect(sources).toHaveLength(1);
    });

    it("Should try again by itself, later each time, when the bot refuses the stream", async () => {
        answerSession(OK);
        watch();

        sources[0].refuse();
        await waitForRetry(RETRY);
        sources[1].refuse();
        await waitFor(() => expect(sessionChecks).toBe(2));

        expect(links).toEqual([1, 2]);
        expect(sources).toHaveLength(2);
        await waitForRetry(2 * RETRY);
    });

    it("Should stop trying once the session has ended", async () => {
        answerSession(UNAUTHENTICATED);
        watch();

        sources[0].refuse();
        await waitFor(() => expect(sessionChecks).toBe(1));
        await waitFor(() => expect(clock.waiting()).toBe(0));
        clock.advance(ActivityConnection.LONGEST_RETRY_MS);

        expect(sources).toHaveLength(1);
    });

    it("Should reconnect when even the heartbeat goes quiet", async () => {
        answerSession(OK);
        watch();
        sources[0].open();

        clock.advance(ActivityConnection.SILENCE_LIMIT_MS);

        expect(sources[0].readyState).toBe(FakeEventSource.CLOSED);
        expect(links).toEqual(["open", 1]);
        await waitForRetry(RETRY);
    });

    it("Should try again even when the session check never answers", async () => {
        mswServer.use(http.get(SESSION_URL, () => waitWith("infinite")));
        watch();

        sources[0].refuse();
        clock.advance(ActivityConnection.SESSION_LIMIT_MS);

        await waitForRetry(RETRY);
        expect(sources).toHaveLength(2);
    });

    it("Should close the stream and leave nothing waiting when stopped", () => {
        const stop = watch();
        sources[0].open();

        stop();

        expect(sources[0].readyState).toBe(FakeEventSource.CLOSED);
        expect(clock.waiting()).toBe(0);
    });
});
