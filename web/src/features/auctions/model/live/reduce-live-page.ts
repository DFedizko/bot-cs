import type { ActivityMessage } from "../activity/activity-message";
import { applyLiveMessages } from "./apply-live-messages";
import { hideLink } from "./hide-link";
import type { LivePage } from "./live-page";
import { loseLink } from "./lose-link";
import { openLink } from "./open-link";
import { settleMoments } from "./settle-moments";

export type LivePageEvent =
    | { type: "messages"; messages: ReadonlyArray<ActivityMessage>; now: number }
    | { type: "opened" }
    | { type: "lost"; attempt: number; since: number }
    | { type: "hidden"; since: number }
    | { type: "settled"; now: number };

export function reduceLivePage(page: LivePage, event: LivePageEvent): LivePage {
    switch (event.type) {
        case "messages":
            return applyLiveMessages(page, event.messages, event.now);
        case "opened":
            return openLink(page);
        case "lost":
            return loseLink(page, event.attempt, event.since);
        case "hidden":
            return hideLink(page, event.since);
        case "settled":
            return settleMoments(page, event.now);
    }
}
