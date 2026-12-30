import { announce } from "./announce";
import type { LivePage } from "./live-page";

const FOUND_BOT = "The page is connected to the bot again";

export function openLink(page: LivePage): LivePage {
    if (page.link.status !== "lost") return page;
    return announce({ ...page, link: { status: "open" } }, [FOUND_BOT]);
}
