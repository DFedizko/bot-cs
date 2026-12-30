import { readViteAppConfig } from "./read-vite-app-config";

const UNHANDLED_REQUESTS = "bypass";
const SWITCH_ON = "true";
const DEV_LATENCY_MS = 400;

export async function startMockBotApi(): Promise<void> {
    if (import.meta.env.VITE_MOCK_BOT_API !== SWITCH_ON) return;
    const [
        { setupWorker },
        { createMockBotApiHandlers },
        { createStoredMockSession },
        { createMockActivityHandler },
        { createMockBiddingPauses },
    ] = await Promise.all([
        import("msw/browser"),
        import("./mock-bot-api/create-mock-bot-api-handlers"),
        import("./mock-bot-api/create-stored-mock-session"),
        import("./mock-bot-api/activity/create-mock-activity-handler"),
        import("./mock-bot-api/create-mock-bidding-pauses"),
    ]);
    const { botApiUrl } = readViteAppConfig();
    const biddingPauses = createMockBiddingPauses();
    const worker = setupWorker(
        ...createMockBotApiHandlers(botApiUrl, {
            latencyMs: DEV_LATENCY_MS,
            session: createStoredMockSession(window.sessionStorage),
            biddingPauses,
        }),
        createMockActivityHandler(botApiUrl, biddingPauses),
    );
    await worker.start({ onUnhandledRequest: UNHANDLED_REQUESTS });
}
