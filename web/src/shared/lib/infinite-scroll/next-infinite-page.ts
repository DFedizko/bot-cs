import type { InfinitePage } from "./infinite-page";

const NEXT = 1;

export const nextInfinitePage = <TItem>({ page, pageSize, total }: InfinitePage<TItem>): number | undefined =>
    page * pageSize < total ? page + NEXT : undefined;
