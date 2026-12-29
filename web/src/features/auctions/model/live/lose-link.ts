import type { LivePage } from "./live-page";

const LOST_BOT = "The page lost the bot";

export function loseLink(page: LivePage, attempt: number, now: number): LivePage {
    if (page.link.status === "lost") return { ...page, link: { ...page.link, attempt } };
    return { ...page, link: { status: "lost", since: now, attempt }, news: LOST_BOT };
}
