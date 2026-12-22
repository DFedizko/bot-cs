export interface ObservabilityProbe {
    isRunningAt(url: string): Promise<boolean>;
}
