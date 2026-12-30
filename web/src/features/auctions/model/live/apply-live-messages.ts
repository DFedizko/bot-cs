import type { LoggedEntry } from "../activity/activity-entry";
import type { ActivityMessage } from "../activity/activity-message";
import { applyActivityMessage } from "../activity/apply-activity-message";
import { announce } from "./announce";
import { chooseMotion } from "./choose-motion";
import { createMoment } from "./create-moment";
import { describeConnection } from "./describe-connection";
import { describeNews } from "./describe-news";
import { describePause } from "./describe-pause";
import { hasTaken } from "./has-taken";
import type { LivePage, PlayingMotion } from "./live-page";
import type { Moment } from "./moment";
import { MOMENT_MS } from "./moment-ms";

type Step = { page: LivePage; arrivals: ReadonlyArray<Moment>; news: ReadonlyArray<string> };

const isWinShown = (moments: ReadonlyArray<Moment>, itemId: string) =>
    moments.some((moment) => moment.itemId === itemId && moment.action === "won");

const showMoment = (moments: ReadonlyArray<Moment>, moment: Moment | null) =>
    moment && !isWinShown(moments, moment.itemId)
        ? [...moments.filter(({ itemId }) => itemId !== moment.itemId), moment]
        : moments;

const listen = (step: Step, entry: LoggedEntry, now: number): Step => {
    const moment = createMoment(step.page, entry, now);
    const words = now - entry.at > MOMENT_MS ? null : describeNews(entry);
    return {
        page: { ...step.page, moments: showMoment(step.page.moments, moment) },
        arrivals: moment ? [...step.arrivals, moment] : step.arrivals,
        news: words ? [...step.news, words] : step.news,
    };
};

const takeMessage = (step: Step, message: ActivityMessage, now: number): Step => {
    const activity = applyActivityMessage(step.page.activity, message);
    if (!activity || activity === step.page.activity) return step;
    const heard =
        message.name === "entry" && hasTaken(activity, message.entry) ? listen(step, message.entry, now) : step;
    return { ...heard, page: { ...heard.page, activity } };
};

const openWithState = (page: LivePage, messages: ReadonlyArray<ActivityMessage>): LivePage["link"] =>
    page.link.status !== "lost" && messages.some(({ name }) => name === "state") ? { status: "open" } : page.link;

const waitForTurn = (moments: ReadonlyArray<Moment>, playing: PlayingMotion | null) =>
    moments.some(({ passedBid }) => passedBid && passedBid.entryId === playing?.entryId)
        ? moments.map((moment) =>
              moment.passedBid?.entryId === playing?.entryId ? { ...moment, isWaitingItsTurn: true } : moment,
          )
        : moments;

export function applyLiveMessages(page: LivePage, messages: ReadonlyArray<ActivityMessage>, now: number): LivePage {
    const start: Step = { page, arrivals: [], news: [] };
    const { page: next, arrivals, news } = messages.reduce((step, message) => takeMessage(step, message, now), start);
    if (next === page) return page;
    const playing = chooseMotion({ playing: page.playing, arrivals, shown: next.moments }, now);
    const shown = {
        ...next,
        playing,
        link: openWithState(page, messages),
        moments: waitForTurn(next.moments, playing),
    };
    return announce(shown, [
        ...news,
        ...describeConnection(page.activity, next.activity),
        ...describePause(page.activity, next.activity),
    ]);
}
