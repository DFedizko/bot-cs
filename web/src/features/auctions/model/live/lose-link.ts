import { announce } from "./announce";
import type { LivePage } from "./live-page";

const LOST_BOT = "The page lost the bot";

export function loseLink(page: LivePage, attempt: number, since: number): LivePage {
    if (page.link.status === "lost") return { ...page, link: { ...page.link, attempt } };
    return announce({ ...page, link: { status: "lost", since, attempt } }, [LOST_BOT]);
}
