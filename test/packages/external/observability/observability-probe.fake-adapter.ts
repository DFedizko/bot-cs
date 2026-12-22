import type { ObservabilityProbe } from "@/packages/infrastructure/observability/observability-probe";

export class ObservabilityProbeFakeAdapter implements ObservabilityProbe {
    constructor(private readonly running = false) {}

    async isRunningAt(): Promise<boolean> {
        return this.running;
    }
}
