import type { HttpRequest, HttpResponse } from "./http-server";

export type StreamMessage = { id?: string; name: string; data: unknown };

export interface EventStream {
    lastIdOf(request: HttpRequest): string | undefined;
    open(messages: AsyncIterable<StreamMessage>): HttpResponse;
}
