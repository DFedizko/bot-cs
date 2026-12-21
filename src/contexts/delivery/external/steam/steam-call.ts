import { SteamTradeError } from "../../infrastructure/steam/errors/steam-trade.error";

export type SteamCallback<T> = (resolve: (value: T) => void, reject: (error: Error) => void) => void;

const MS_IN_SECOND = 1000;

export class SteamCall {
    constructor(private readonly timeoutMs: number) {}

    run<T>(step: string, call: SteamCallback<T>): Promise<T> {
        return new Promise<T>((resolve, reject) => {
            const timer = setTimeout(() => reject(this.timedOut(step)), this.timeoutMs);
            const fail = (error: Error) => {
                clearTimeout(timer);
                reject(error);
            };
            try {
                call((value) => {
                    clearTimeout(timer);
                    resolve(value);
                }, fail);
            } catch (error) {
                fail(error instanceof Error ? error : new Error(String(error)));
            }
        });
    }

    private timedOut(step: string): SteamTradeError {
        return new SteamTradeError(`Steam ${step} timed out after ${this.timeoutMs / MS_IN_SECOND}s`);
    }
}
