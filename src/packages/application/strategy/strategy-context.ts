export interface StrategyContext<TPayload> {
    execute(payload: TPayload): Promise<void>;
}
