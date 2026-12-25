import { readViteAppConfig } from "./read-vite-app-config";

const UNHANDLED_REQUESTS = "bypass";
const SWITCH_ON = "true";
const DEV_LATENCY_MS = 400;

export async function startMockBotApi(): Promise<void> {
    if (import.meta.env.VITE_MOCK_BOT_API !== SWITCH_ON) return;
    const [{ setupWorker }, { createMockBotApiHandlers }, { createStoredMockSession }] = await Promise.all([
        import("msw/browser"),
        import("./mock-bot-api/create-mock-bot-api-handlers"),
        import("./mock-bot-api/create-stored-mock-session"),
    ]);
    const worker = setupWorker(
        ...createMockBotApiHandlers(readViteAppConfig().botApiUrl, {
            latencyMs: DEV_LATENCY_MS,
            session: createStoredMockSession(window.sessionStorage),
        }),
    );
    await worker.start({ onUnhandledRequest: UNHANDLED_REQUESTS });
}
