import type { LivePage } from "./live-page";

const FOUND_BOT = "The page is connected to the bot again";

export function openLink(page: LivePage): LivePage {
    return { ...page, link: { status: "open" }, news: page.link.status === "lost" ? FOUND_BOT : page.news };
}
