import type { PageStatus } from "../../../model/live/to-page-status";

type LostSide = Extract<PageStatus, { kind: "lost" }>["lost"];

export const LOST_WORDS: Readonly<Record<LostSide, { title: string; note: string }>> = {
    bot: {
        title: "This page lost the bot",
        note: "The bot may still be bidding, but this page can't see it until the connection is back.",
    },
    marketplace: {
        title: "The bot lost the marketplace",
        note: "The bids already placed still count, but the bot can't answer other bidders until it's back.",
    },
};
