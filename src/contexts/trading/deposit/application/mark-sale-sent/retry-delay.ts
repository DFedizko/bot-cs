export interface RetryDelay {
    wait(milliseconds: number): Promise<void>;
}
