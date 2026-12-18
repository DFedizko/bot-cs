import { ALL_TRADES } from "./all-trades";
import type { TradesQuery } from "./trades-query";
import type { TradesSearch } from "./trades-search";

const chosen = <TValue extends string>(value: TValue | typeof ALL_TRADES): TValue | undefined =>
    value === ALL_TRADES ? undefined : value;

export function toTradesQuery({ status, origin, q, sort, order, page, pageSize }: TradesSearch): TradesQuery {
    const search = q.trim();
    return { page, pageSize, sort, order, status: chosen(status), origin: chosen(origin), search: search || undefined };
}
