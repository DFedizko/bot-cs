import type { ObservabilityProbe } from "@/packages/infrastructure/observability/observability-probe";
import type { Terminal } from "@/packages/infrastructure/terminal/terminal";
import type { StartupUrls } from "./startup-urls";

export class StartupAnnouncer {
    constructor(
        private readonly terminal: Terminal,
        private readonly probe: ObservabilityProbe,
    ) {}

    async announce(urls: StartupUrls): Promise<void> {
        try {
            const observable = await this.probe.isRunningAt(urls.probed);
            await this.terminal.print(this.describe(urls, observable));
        } catch {
            return;
        }
    }

    private describe({ server, docs, observability }: StartupUrls, observable: boolean): string {
        const lines = [
            `Server running at ${server}`,
            ...(docs === undefined ? [] : [`Docs available at ${docs}`]),
            ...(observable ? [`Observability available at ${observability}`] : []),
        ];
        return `\n${lines.join("\n")}\n\n`;
    }
}
