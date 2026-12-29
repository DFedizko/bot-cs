import type { LivePage } from "./live-page";

const NEWS_SEPARATOR = ". ";

export function announce(page: LivePage, news: ReadonlyArray<string>): LivePage {
    if (news.length === 0) return page;
    return { ...page, news: news.join(NEWS_SEPARATOR), newsCount: page.newsCount + 1 };
}
