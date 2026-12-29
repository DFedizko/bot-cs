import type { Clock } from "@/packages/application/clock";
import type { Timer } from "../../../infrastructure/deferred-command/timer";
import type { StreamMessage } from "../../../infrastructure/http/event-stream";

type SsePageTools = { clock: Clock; timer: Timer; onClose: () => void };
type Arrived = IteratorResult<StreamMessage>;

export class SsePage implements AsyncIterableIterator<string> {
    private static readonly HEARTBEAT_MS = 10_000;
    private static readonly HEARTBEAT_NAME = "heartbeat";
    private static readonly ENDED: IteratorResult<string> = { done: true, value: undefined };
    private message?: Promise<Arrived>;
    private heartbeat?: Promise<undefined>;

    constructor(
        private readonly messages: AsyncIterator<StreamMessage>,
        private readonly tools: SsePageTools,
    ) {}

    [Symbol.asyncIterator](): this {
        return this;
    }

    async next(): Promise<IteratorResult<string>> {
        this.message ??= this.messages.next();
        this.heartbeat ??= this.waitHeartbeat();
        const arrived = await Promise.race([this.message, this.heartbeat]);
        if (!arrived) return this.beat();
        this.message = undefined;
        if (arrived.done) return this.end();
        return { done: false, value: this.write(arrived.value) };
    }

    async return(): Promise<IteratorResult<string>> {
        await this.messages.return?.();
        return this.end();
    }

    private waitHeartbeat(): Promise<undefined> {
        return new Promise((resolve) => this.tools.timer.defer(() => resolve(undefined), SsePage.HEARTBEAT_MS));
    }

    private beat(): IteratorResult<string> {
        this.heartbeat = undefined;
        const data = { now: this.tools.clock.now() };
        return { done: false, value: this.write({ name: SsePage.HEARTBEAT_NAME, data }) };
    }

    private end(): IteratorResult<string> {
        this.tools.onClose();
        return SsePage.ENDED;
    }

    private write({ id, name, data }: StreamMessage): string {
        const idLine = id === undefined ? "" : `id: ${id}\n`;
        return `${idLine}event: ${name}\ndata: ${JSON.stringify(data)}\n\n`;
    }
}
