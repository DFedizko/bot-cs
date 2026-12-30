export type MockBiddingPause = { paused: boolean; since: number | null };

type Listener = (accountId: string, pause: MockBiddingPause) => void;

export type MockBiddingPauses = {
    read: (accountId: string) => MockBiddingPause;
    change: (accountId: string, paused: boolean) => void;
    subscribe: (listener: Listener) => void;
};

const RUNNING: MockBiddingPause = { paused: false, since: null };

export function createMockBiddingPauses(
    initial: Readonly<Record<string, MockBiddingPause>> = {},
    now: () => number = () => Date.now(),
): MockBiddingPauses {
    const pauses = new Map(Object.entries(initial));
    const listeners = new Set<Listener>();
    const read = (accountId: string) => pauses.get(accountId) ?? RUNNING;
    return {
        read,
        change: (accountId, paused) => {
            if (read(accountId).paused === paused) return;
            const next = paused ? { paused, since: now() } : RUNNING;
            pauses.set(accountId, next);
            listeners.forEach((listener) => listener(accountId, next));
        },
        subscribe: (listener) => void listeners.add(listener),
    };
}
