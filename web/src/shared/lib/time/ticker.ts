export interface Ticker {
    now: () => number;
    subscribe: (onTick: () => void) => () => void;
}
