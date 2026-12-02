import { FIRST_INFINITE_PAGE } from "./first-infinite-page";

export const infinitePageOf = (index: number, pageSize: number): number =>
    Math.floor(index / pageSize) + FIRST_INFINITE_PAGE;
