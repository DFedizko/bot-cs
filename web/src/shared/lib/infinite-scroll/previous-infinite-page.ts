import { FIRST_INFINITE_PAGE } from "./first-infinite-page";
import type { InfinitePage } from "./infinite-page";

const PREVIOUS = 1;

export const previousInfinitePage = <TItem>({ page }: InfinitePage<TItem>): number | undefined =>
    page > FIRST_INFINITE_PAGE ? page - PREVIOUS : undefined;
