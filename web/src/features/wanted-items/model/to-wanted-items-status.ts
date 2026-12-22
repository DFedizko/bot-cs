import type { WantedItemsCounts } from "./wanted-items-page";

export type WantedItemsStatus = "loading" | "error" | "empty" | "ready";

const NONE = 0;

type WantedItemsQueryState = {
    isPending: boolean;
    isError: boolean;
    isPlaceholderData: boolean;
    total: number | undefined;
    counts: WantedItemsCounts | undefined;
};

export function toWantedItemsStatus({
    isPending,
    isError,
    isPlaceholderData,
    total,
    counts,
}: WantedItemsQueryState): WantedItemsStatus {
    if (isError) return "error";
    if (isPending || !counts) return "loading";
    if (counts.all === NONE) return "empty";
    return isPlaceholderData && total === NONE ? "loading" : "ready";
}
