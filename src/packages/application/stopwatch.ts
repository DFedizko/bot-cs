export type ElapsedMs = () => number;

export interface Stopwatch {
    start(): ElapsedMs;
}
