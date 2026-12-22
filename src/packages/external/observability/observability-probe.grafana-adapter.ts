import type { ObservabilityProbe } from "@/packages/infrastructure/observability/observability-probe";

type GrafanaHealth = { database?: unknown } | null;

export class ObservabilityProbeGrafanaAdapter implements ObservabilityProbe {
    private static readonly HEALTH_PATH = "/api/health";
    private static readonly HEALTHY = "ok";
    private static readonly TRAILING_SLASHES = /\/+$/;

    constructor(private readonly timeoutMs: number) {}

    async isRunningAt(url: string): Promise<boolean> {
        try {
            const response = await this.requestHealth(new URL(url));
            const health = (await response.json()) as GrafanaHealth;
            return response.ok && health?.database === ObservabilityProbeGrafanaAdapter.HEALTHY;
        } catch {
            return false;
        }
    }

    private requestHealth(url: URL): Promise<Response> {
        const headers = this.authorizationOf(url);
        const basePath = url.pathname.replace(ObservabilityProbeGrafanaAdapter.TRAILING_SLASHES, "");
        const healthUrl = `${url.origin}${basePath}${ObservabilityProbeGrafanaAdapter.HEALTH_PATH}${url.search}`;
        return fetch(healthUrl, { headers, signal: AbortSignal.timeout(this.timeoutMs) });
    }

    private authorizationOf({ username, password }: URL): Record<string, string> {
        if (!username && !password) return {};
        const credentials = `${decodeURIComponent(username)}:${decodeURIComponent(password)}`;
        return { authorization: `Basic ${Buffer.from(credentials).toString("base64")}` };
    }
}
