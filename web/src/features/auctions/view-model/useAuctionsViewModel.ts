import { useMemo } from "react";
import { listShownSkins } from "../model/live/list-shown-skins";
import { toPageStatus } from "../model/live/to-page-status";
import { usePauseControl } from "./hooks/usePauseControl";
import { useLivePage } from "./hooks/useLivePage";
import { useWatchedItemsService } from "./ports/watched-items.service";
import { useWatchedCountQuery } from "./queries/useWatchedCountQuery";

export type AuctionsViewModel = ReturnType<typeof useAuctionsViewModel>;

export function useAuctionsViewModel(accountId: string) {
    const { page, clock } = useLivePage(accountId);
    const { data: watchedCount = null } = useWatchedCountQuery(useWatchedItemsService(), accountId);
    const { activity, link, moments, playing, news, newsCount } = page;
    const { auctions, trades } = useMemo(() => listShownSkins({ activity, moments }), [activity, moments]);
    const status = useMemo(() => toPageStatus({ activity, link }), [activity, link]);
    const pauseControl = usePauseControl(accountId, {
        streamed: activity?.bidding ?? null,
        isBotLost: link.status === "lost",
    });
    return {
        clock,
        status,
        auctions,
        trades,
        news,
        newsCount,
        watchedCount,
        pauseControl,
        activity,
        playingId: playing?.entryId ?? null,
    };
}
