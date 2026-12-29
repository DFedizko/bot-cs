import { ClockFakeAdapter, START_OF_TEST_MS } from "@/packages/external/clock/clock.fake-adapter";
import { EventStreamSseAdapter } from "@/packages/external/http/server/event-stream.sse-adapter";
import type { StreamMessage } from "@/packages/infrastructure/http/event-stream";
import { TooManyStreamsError } from "@/packages/infrastructure/http/errors/too-many-streams.error";
import type { HttpRequest } from "@/packages/infrastructure/http/http-server";
import { HeldTimerFakeAdapter } from "@/contexts/trade-records/external/scheduling/held-timer.fake-adapter";
import { LiveSourceStub } from "@/packages/infrastructure/http/__stubs__/live-source.stub";

const HEARTBEAT_MS = 10_000;
const MAX_OPEN = 20;
const NEWS: StreamMessage = { id: "run-7", name: "news", data: { text: "two\nlines" } };
const NEWS_TEXT = 'id: run-7\nevent: news\ndata: {"text":"two\\nlines"}\n\n';
const HEARTBEAT_TEXT = `event: heartbeat\ndata: {"now":${START_OF_TEST_MS}}\n\n`;
const NO_HEADERS: HttpRequest = { params: {}, searchParams: {}, headers: {}, cookies: {}, body: undefined };

let timer: HeldTimerFakeAdapter;
let eventStream: EventStreamSseAdapter;

const read = (source: LiveSourceStub<StreamMessage>): AsyncIterator<string> =>
    eventStream.open(source).stream![Symbol.asyncIterator]();
const openMany = (count: number): AsyncIterator<string>[] =>
    Array.from({ length: count }, () => read(new LiveSourceStub<StreamMessage>()));

describe("EventStreamSseAdapter", () => {
    beforeEach(() => {
        timer = new HeldTimerFakeAdapter();
        eventStream = new EventStreamSseAdapter(new ClockFakeAdapter(), timer);
    });

    it("Should answer with headers that forbid caching and rewriting", () => {
        const { headers } = eventStream.open(new LiveSourceStub<StreamMessage>());

        expect(headers).toEqual({ "content-type": "text/event-stream", "cache-control": "no-cache, no-transform" });
    });

    it("Should write each message as one event", async () => {
        const page = read(new LiveSourceStub([NEWS]));

        const first = await page.next();

        expect(first.value).toBe(NEWS_TEXT);
    });

    it("Should tell the time when nothing happens and lose no later message", async () => {
        const source = new LiveSourceStub<StreamMessage>();
        const page = read(source);

        const quiet = page.next();
        timer.runNext();
        const beat = await quiet;
        const news = page.next();
        source.push(NEWS);

        expect([beat.value, (await news).value]).toEqual([HEARTBEAT_TEXT, NEWS_TEXT]);
        expect(timer.delays).toEqual([HEARTBEAT_MS]);
    });

    it("Should keep one heartbeat waiting, however many messages it sends", async () => {
        const page = read(new LiveSourceStub([NEWS, NEWS, NEWS]));

        await page.next();
        await page.next();
        await page.next();

        expect(timer.delays).toHaveLength(1);
    });

    it("Should end when the messages end", async () => {
        const source = new LiveSourceStub<StreamMessage>();
        const page = read(source);

        const last = page.next();
        await source.return();

        expect((await last).done).toBe(true);
    });

    it("Should close the messages when the page leaves", async () => {
        const source = new LiveSourceStub<StreamMessage>();

        await read(source).return?.();

        expect(source.closed).toBe(true);
    });

    it("Should refuse one page too many", () => {
        openMany(MAX_OPEN);

        expect(() => openMany(1)).toThrow(TooManyStreamsError);
    });

    it("Should close the messages of a refused page", () => {
        openMany(MAX_OPEN);
        const refused = new LiveSourceStub<StreamMessage>();

        expect(() => eventStream.open(refused)).toThrow(TooManyStreamsError);
        expect(refused.closed).toBe(true);
    });

    it("Should give the place of a page that left to another one", async () => {
        const [first] = openMany(MAX_OPEN);

        await first?.return?.();
        await first?.return?.();

        expect(() => openMany(1)).not.toThrow();
        expect(() => openMany(1)).toThrow(TooManyStreamsError);
    });

    it("Should give the place of a page whose messages ended to another one", async () => {
        const source = new LiveSourceStub<StreamMessage>();
        const page = read(source);
        openMany(MAX_OPEN - 1);

        const last = page.next();
        await source.return();
        await last;

        expect(() => openMany(1)).not.toThrow();
    });

    it("Should read the last message the page received", () => {
        const reconnecting = { ...NO_HEADERS, headers: { "last-event-id": "run-7" } };

        expect([eventStream.lastIdOf(reconnecting), eventStream.lastIdOf(NO_HEADERS)]).toEqual(["run-7", undefined]);
    });
});
