import { useEffect, useReducer, useState, useSyncExternalStore } from "react";
import type { ActivityMessage } from "../../model/activity/activity-message";
import { NEW_LIVE_PAGE } from "../../model/live/new-live-page";
import { nextSettleAt } from "../../model/live/next-settle-at";
import { reduceLivePage } from "../../model/live/reduce-live-page";
import { timeUntilTomorrow } from "../../model/live/time-until-tomorrow";
import { BotClock } from "../bot-clock";
import { MessageBatch } from "../message-batch";
import { useActivityStream } from "../ports/activity-stream";
import { usePageClock } from "../ports/page-clock";
import { usePageVisibility } from "../ports/page-visibility";

const readBotTime = (message: ActivityMessage) => {
    if (message.name === "state") return message.state.now;
    return message.name === "heartbeat" ? message.now : null;
};

const countVisit = (visit: number) => visit + 1;

export function useLivePage(accountId: string) {
    const stream = useActivityStream();
    const pageClock = usePageClock();
    const visibility = usePageVisibility();
    const [clock] = useState(() => new BotClock(pageClock));
    const [page, dispatch] = useReducer(reduceLivePage, NEW_LIVE_PAGE);
    const isVisible = useSyncExternalStore(visibility.subscribe, visibility.isVisible);
    const isOpen = page.activity !== null;
    const [visit, reopen] = useReducer(countVisit, 1);
    const settleAt = nextSettleAt(page);

    useEffect(() => {
        if (!isVisible) return;
        const batch = new MessageBatch(pageClock, (messages) =>
            dispatch({ type: "messages", messages, now: clock.now() }),
        );
        const stop = stream.watch(accountId, {
            onMessage: (message) => {
                const botTime = readBotTime(message);
                if (botTime !== null) clock.sync(botTime);
                clock.hear();
                batch.add(message);
            },
            onOpen: () => dispatch({ type: "opened" }),
            onLost: (attempt) => dispatch({ type: "lost", attempt, since: clock.heardAt() }),
        });
        return () => {
            stop();
            batch.clear();
        };
    }, [accountId, clock, isVisible, pageClock, stream, visit]);

    useEffect(() => {
        if (!isVisible) dispatch({ type: "hidden", since: clock.heardAt() });
    }, [clock, isVisible]);

    useEffect(() => {
        if (!isOpen) return;
        return pageClock.after(timeUntilTomorrow(clock.now()), reopen);
    }, [clock, isOpen, pageClock, visit]);

    useEffect(() => {
        if (settleAt === null) return;
        return pageClock.after(settleAt - clock.now(), () =>
            dispatch({ type: "settled", now: Math.max(settleAt, clock.now()) }),
        );
    }, [clock, pageClock, settleAt]);

    return { page, clock };
}
