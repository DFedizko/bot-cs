import type { ActivityMessage } from "../activity/activity-message";
import { applyLiveMessages } from "./apply-live-messages";
import type { LivePage } from "./live-page";
import { loseLink } from "./lose-link";
import { openLink } from "./open-link";
import { settleMoments } from "./settle-moments";

export type LivePageEvent =
    | { type: "messages"; messages: ReadonlyArray<ActivityMessage>; now: number }
    | { type: "opened" }
    | { type: "lost"; attempt: number; now: number }
    | { type: "settled"; now: number };

export function reduceLivePage(page: LivePage, event: LivePageEvent): LivePage {
    switch (event.type) {
        case "messages":
            return applyLiveMessages(page, event.messages, event.now);
        case "opened":
            return openLink(page);
        case "lost":
            return loseLink(page, event.attempt, event.now);
        case "settled":
            return settleMoments(page, event.now);
    }
}
