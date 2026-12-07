export interface StrategyHandler<TPayload> {
    handle(payload: TPayload): Promise<void>;
}
