import type { HttpClient } from "@/shared/lib/http/http-client";
import type { ActivityStream, ActivityWatcher } from "../ports/activity-stream";
import type { PageClock } from "../ports/page-clock";
import { ActivityConnection } from "./activity-connection";

type StreamTools = { http: HttpClient; clock: PageClock; openSource?: (url: string) => EventSource };

export class EventSourceActivityStream implements ActivityStream {
    constructor(
        private readonly baseUrl: string,
        private readonly tools: StreamTools,
    ) {}

    watch(accountId: string, watcher: ActivityWatcher): () => void {
        const { http, clock, openSource = (address) => new EventSource(address) } = this.tools;
        const open = () => openSource(this.urlOf(accountId));
        const connection = new ActivityConnection({ http, clock, open }, watcher);
        connection.start();
        return () => connection.stop();
    }

    private urlOf(accountId: string): string {
        const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
        return `${this.baseUrl}/accounts/${accountId}/activity?${new URLSearchParams({ timeZone }).toString()}`;
    }
}
