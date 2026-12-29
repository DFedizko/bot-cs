type Listener = (event: MessageEvent<string>) => void;
type Sent = { id?: string; name: string; data: unknown };

export class FakeEventSource {
    static readonly CONNECTING = 0;
    static readonly OPEN = 1;
    static readonly CLOSED = 2;
    readonly CLOSED = FakeEventSource.CLOSED;
    readyState = FakeEventSource.CONNECTING;
    onopen: (() => void) | null = null;
    onerror: (() => void) | null = null;
    private readonly listeners = new Map<string, Listener>();

    constructor(readonly url: string) {}

    addEventListener(name: string, listener: Listener): void {
        this.listeners.set(name, listener);
    }

    close(): void {
        this.readyState = FakeEventSource.CLOSED;
    }

    open(): void {
        this.readyState = FakeEventSource.OPEN;
        this.onopen?.();
    }

    send({ id = "", name, data }: Sent): void {
        this.listeners.get(name)?.(new MessageEvent(name, { data: JSON.stringify(data), lastEventId: id }));
    }

    cut(): void {
        this.readyState = FakeEventSource.CONNECTING;
        this.onerror?.();
    }

    refuse(): void {
        this.readyState = FakeEventSource.CLOSED;
        this.onerror?.();
    }
}
