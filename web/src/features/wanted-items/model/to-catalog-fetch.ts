import type { CatalogFetch } from "./catalog-fetch";
import { catalogPageOf } from "./catalog-page-of";

type Span = { first: number; last: number };

type CatalogFetchState = { rows: Span; kept: Span | null; pageSize: number };

const NEIGHBOUR = 1;

export function toCatalogFetch({ rows, kept, pageSize }: CatalogFetchState): CatalogFetch {
    if (!kept) return { kind: "none" };
    const first = catalogPageOf(rows.first, pageSize);
    const last = catalogPageOf(rows.last, pageSize);
    if (last < kept.first - NEIGHBOUR || first > kept.last + NEIGHBOUR) return { kind: "jump", page: first };
    if (last > kept.last) return { kind: "next" };
    if (first < kept.first) return { kind: "previous" };
    return { kind: "none" };
}
