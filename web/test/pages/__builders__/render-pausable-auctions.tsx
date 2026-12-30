import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { pauseEntry } from "@/features/auctions/__builders__/activity-entries.builder";
import { createMockBiddingPauses } from "@/shared/adapters/mock-bot-api/create-mock-bidding-pauses";
import type { MockBiddingPause } from "@/shared/adapters/mock-bot-api/create-mock-bidding-pauses";
import { renderAuctions } from "./render-auctions";

const ACCOUNT_ID = "9000003";
export const PAUSED_AT = new Date(2026, 5, 10, 14, 32).getTime();
export const PAUSED: MockBiddingPause = { paused: true, since: PAUSED_AT };
const RUNNING: MockBiddingPause = { paused: false, since: null };

export const pauseButton = () => screen.findByRole("button", { name: "Pause bidding" });
export const resumeButton = () => screen.findByRole("button", { name: "Resume bidding" });
export const pausedNotice = () => screen.findByRole("region", { name: "Bidding paused" });

export async function renderPausableAuctions(bidding: MockBiddingPause = RUNNING) {
    const pauses = createMockBiddingPauses({ [ACCOUNT_ID]: bidding }, () => PAUSED_AT);
    const page = await renderAuctions({ biddingPauses: pauses });
    page.present({ now: PAUSED_AT, bidding });
    const changeElsewhere = (paused: boolean) => {
        pauses.change(ACCOUNT_ID, paused);
        page.tell(pauseEntry(paused ? "bidding_paused" : "bidding_resumed", { at: PAUSED_AT }));
    };
    const isPausedInBot = () => pauses.read(ACCOUNT_ID).paused;
    return { ...page, pauses, changeElsewhere, isPausedInBot, user: userEvent.setup() };
}
