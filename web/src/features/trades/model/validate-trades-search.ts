import { ALL_TRADES } from "./all-trades";
import { DEFAULT_TRADES_SEARCH } from "./default-trades-search";
import { SORT_ORDERS } from "./sort-order";
import { TRADE_ORIGINS } from "./trade-origins";
import { TRADE_STATUSES } from "./trade-statuses";
import { TRADES_PAGE_SIZES } from "./trades-page-sizes";
import type { TradesSearch } from "./trades-search";
import { TRADES_SORT_FIELDS } from "./trades-sort-field";

const FIRST_PAGE = 1;
const STATUS_CHOICES: ReadonlyArray<TradesSearch["status"]> = [ALL_TRADES, ...TRADE_STATUSES];
const ORIGIN_CHOICES: ReadonlyArray<TradesSearch["origin"]> = [ALL_TRADES, ...TRADE_ORIGINS];

export type RawTradesSearch = Partial<Record<keyof TradesSearch, unknown>>;

const pickOne = <TValue>(allowed: ReadonlyArray<TValue>, value: unknown, fallback: TValue): TValue =>
    allowed.find((candidate) => candidate === value) ?? fallback;

const readPage = (value: unknown) => {
    const page = Number(value);
    return Number.isInteger(page) && page >= FIRST_PAGE ? page : FIRST_PAGE;
};

const readText = (value: unknown) => (typeof value === "string" ? value : DEFAULT_TRADES_SEARCH.q);

export function validateTradesSearch(search: RawTradesSearch): TradesSearch {
    return {
        status: pickOne(STATUS_CHOICES, search.status, DEFAULT_TRADES_SEARCH.status),
        origin: pickOne(ORIGIN_CHOICES, search.origin, DEFAULT_TRADES_SEARCH.origin),
        q: readText(search.q),
        sort: pickOne(TRADES_SORT_FIELDS, search.sort, DEFAULT_TRADES_SEARCH.sort),
        order: pickOne(SORT_ORDERS, search.order, DEFAULT_TRADES_SEARCH.order),
        page: readPage(search.page),
        pageSize: pickOne(TRADES_PAGE_SIZES, Number(search.pageSize), DEFAULT_TRADES_SEARCH.pageSize),
    };
}
