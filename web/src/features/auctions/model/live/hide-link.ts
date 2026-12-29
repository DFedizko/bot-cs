import type { LivePage } from "./live-page";

export function hideLink(page: LivePage, since: number): LivePage {
    if (!page.activity) return page;
    return { ...page, link: { status: "returning", since: page.link.status === "lost" ? page.link.since : since } };
}
