import type { Clock } from "@/packages/application/clock";
import type { Timer } from "../../../infrastructure/deferred-command/timer";
import { TooManyStreamsError } from "../../../infrastructure/http/errors/too-many-streams.error";
import type { EventStream, StreamMessage } from "../../../infrastructure/http/event-stream";
import type { HttpRequest, HttpResponse } from "../../../infrastructure/http/http-server";
import { SsePage } from "./sse-page";

export class EventStreamSseAdapter implements EventStream {
    private static readonly MAX_OPEN_PAGES = 20;
    private static readonly LAST_ID_HEADER = "last-event-id";
    private static readonly HEADERS = {
        "content-type": "text/event-stream",
        "cache-control": "no-cache, no-transform",
    };
    private readonly pages = new Set<SsePage>();

    constructor(
        private readonly clock: Clock,
        private readonly timer: Timer,
    ) {}

    lastIdOf({ headers }: HttpRequest): string | undefined {
        return headers[EventStreamSseAdapter.LAST_ID_HEADER];
    }

    open(messages: AsyncIterable<StreamMessage>): HttpResponse {
        const source = messages[Symbol.asyncIterator]();
        if (this.pages.size >= EventStreamSseAdapter.MAX_OPEN_PAGES) this.refuse(source);
        const page: SsePage = new SsePage(source, {
            clock: this.clock,
            timer: this.timer,
            onClose: () => this.pages.delete(page),
        });
        this.pages.add(page);
        return { stream: page, headers: EventStreamSseAdapter.HEADERS };
    }

    private refuse(source: AsyncIterator<StreamMessage>): never {
        void source.return?.();
        throw new TooManyStreamsError();
    }
}
