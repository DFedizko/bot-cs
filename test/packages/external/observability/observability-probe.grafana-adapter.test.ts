import { ObservabilityProbeGrafanaAdapter } from "@/packages/external/observability/observability-probe.grafana-adapter";

const ANY_FREE_PORT = 0;
const TIMEOUT_MS = 100;
const HEALTH_PATH = "/api/health";
const HEALTHY = { database: "ok" };
const NOT_FOUND = 404;
const SERVICE_UNAVAILABLE = 503;
const CREDENTIALS = "viewer:p%40ss";
const DECODED_CREDENTIALS = "viewer:p@ss";

const neverAnswer = () => new Promise<Response>(() => undefined);

let server: ReturnType<typeof Bun.serve>;

const serve = (answer: (request: Request) => Response | Promise<Response>): string => {
    server = Bun.serve({ port: ANY_FREE_PORT, fetch: answer });
    return `http://localhost:${server.port}`;
};

const answerAt = (path: string) => (request: Request) =>
    new URL(request.url).pathname === path ? Response.json(HEALTHY) : new Response(null, { status: NOT_FOUND });

const isRunningAt = (url: string) => new ObservabilityProbeGrafanaAdapter(TIMEOUT_MS).isRunningAt(url);

describe("ObservabilityProbeGrafanaAdapter", () => {
    afterEach(async () => {
        await server.stop(true);
    });

    it("Should be running when Grafana says it is healthy", async () => {
        const url = serve(answerAt(HEALTH_PATH));

        const running = await isRunningAt(url);

        expect(running).toBe(true);
    });

    it("Should find Grafana served under a path", async () => {
        const url = serve(answerAt(`/grafana${HEALTH_PATH}`));

        const running = await isRunningAt(`${url}/grafana/`);

        expect(running).toBe(true);
    });

    it("Should send the credentials of the url as basic authentication", async () => {
        const expected = `Basic ${btoa(DECODED_CREDENTIALS)}`;
        const url = serve((request) =>
            Response.json(request.headers.get("authorization") === expected ? HEALTHY : null),
        );

        const running = await isRunningAt(url.replace("//", `//${CREDENTIALS}@`));

        expect(running).toBe(true);
    });

    it("Should not be running when Grafana answers with an error", async () => {
        const url = serve(() => Response.json(HEALTHY, { status: SERVICE_UNAVAILABLE }));

        const running = await isRunningAt(url);

        expect(running).toBe(false);
    });

    it("Should not be running when another app answers on that port", async () => {
        const url = serve(() => new Response("<html></html>"));

        const running = await isRunningAt(url);

        expect(running).toBe(false);
    });

    it("Should not be running when nothing listens there", async () => {
        const url = serve(neverAnswer);
        await server.stop(true);

        const running = await isRunningAt(url);

        expect(running).toBe(false);
    });

    it("Should not be running when Grafana is slower than the timeout", async () => {
        const url = serve(neverAnswer);

        const running = await isRunningAt(url);

        expect(running).toBe(false);
    });
});
