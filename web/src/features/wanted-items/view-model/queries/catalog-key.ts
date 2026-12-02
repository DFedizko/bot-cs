import type { InfiniteStart } from "@/shared/lib/infinite-scroll/infinite-start";

export const catalogKey = (query: string | null, { page, jump }: InfiniteStart) =>
    ["catalog", query, page, jump] as const;
