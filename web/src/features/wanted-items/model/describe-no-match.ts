import type { WantedItemsFilter } from "./wanted-items-filter";

const LOOKED_AT: Readonly<Record<WantedItemsFilter, string>> = {
    all: "wanted items",
    active: "active wanted items",
    paused: "paused wanted items",
};

export const describeNoMatch = (text: string, filter: WantedItemsFilter) => `No ${LOOKED_AT[filter]} match “${text}”`;
