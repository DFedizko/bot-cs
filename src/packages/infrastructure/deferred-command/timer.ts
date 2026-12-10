export interface Timer {
    defer(task: () => void, delayMs: number): void;
}
