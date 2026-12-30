import type { PauseControl } from "./pause-control";

const LOST_BOT = "You can't pause or resume bidding until this page finds the bot again.";
const UNREADABLE = "Couldn't read whether bidding is paused.";

export function explainDisabledPause({
    isBotLost,
    isUnreadable,
}: Pick<PauseControl, "isBotLost" | "isUnreadable">): string | null {
    if (isBotLost) return LOST_BOT;
    return isUnreadable ? UNREADABLE : null;
}
