import type { InfiniteFetch } from "./infinite-fetch";
import { infinitePageOf } from "./infinite-page-of";
import type { RowSpan } from "./row-span";

type InfiniteFetchState = { rows: RowSpan; kept: RowSpan | null; pageSize: number };

const NEIGHBOUR = 1;

export function toInfiniteFetch({ rows, kept, pageSize }: InfiniteFetchState): InfiniteFetch {
    if (!kept) return { kind: "none" };
    const first = infinitePageOf(rows.first, pageSize);
    const last = infinitePageOf(rows.last, pageSize);
    if (last < kept.first - NEIGHBOUR || first > kept.last + NEIGHBOUR) return { kind: "jump", page: first };
    if (last > kept.last) return { kind: "next" };
    if (first < kept.first) return { kind: "previous" };
    return { kind: "none" };
}
