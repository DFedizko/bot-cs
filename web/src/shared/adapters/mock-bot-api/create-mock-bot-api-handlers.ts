import { delay } from "msw";
import { createOpenApiHttp } from "openapi-msw";
import type { paths } from "@/shared/api/bot-api";
import type { Currency } from "@/shared/model/currency/currency";
import { isCurrency } from "@/shared/model/currency/is-currency";
import { convertMockAccount } from "./convert-mock-account";
import { convertMockWantedItem } from "./convert-mock-wanted-item";
import { createMockAuthHandlers } from "./create-mock-auth-handlers";
import { createMockBiddingHandlers } from "./create-mock-bidding-handlers";
import { createMockBiddingPauses } from "./create-mock-bidding-pauses";
import type { MockBiddingPauses } from "./create-mock-bidding-pauses";
import { createMockCatalog } from "./create-mock-catalog";
import { createMockSession } from "./create-mock-session";
import type { MockSession } from "./create-mock-session";
import { createMockWantedItems } from "./create-mock-wanted-items";
import { editMockWantedItem } from "./edit-mock-wanted-item";
import type { MockWantedItemChanges } from "./edit-mock-wanted-item";
import { listMockCatalogWears } from "./list-mock-catalog-wears";
import { listMockWantedItems } from "./list-mock-wanted-items";
import type { MockAccount } from "./mock-account";
import { MOCK_ACCOUNT_EXAMPLES } from "./mock-account-examples";
import type { MockCatalogItem } from "./mock-catalog-item";
import type { MockWantedItem, MockWantedItemsQuery } from "./mock-wanted-item";
import { searchMockCatalog } from "./search-mock-catalog";
import { createMockTradeRecords } from "./create-mock-trade-records";
import { listMockTradeRecords } from "./list-mock-trade-records";
import type { MockTradeRecord } from "./mock-trade-record";
import { readMockTradeRecordsQuery } from "./read-mock-trade-records-query";
import { toMockWantedItem } from "./to-mock-wanted-item";
import { chartMockProfit } from "./chart-mock-profit";
import { forecastMockCapital } from "./forecast-mock-capital";
import { readMockDashboardPeriod } from "./read-mock-dashboard-period";
import { SHOW_MOCK_DASHBOARD_IN } from "./show-mock-dashboard-in";
import { summarizeMockTrades } from "./summarize-mock-trades";

export type MockBotApiData = {
    accounts?: ReadonlyArray<MockAccount>;
    wantedItems?: Readonly<Record<string, ReadonlyArray<MockWantedItem>>>;
    catalog?: ReadonlyArray<MockCatalogItem>;
    tradeRecords?: ReadonlyArray<MockTradeRecord>;
    session?: MockSession;
    biddingPauses?: MockBiddingPauses;
    latencyMs?: number;
};

const NOT_FOUND = { code: "WANTED_ITEM_NOT_FOUND", message: "The account doesn't want the item" };
const MALFORMED_BODY = { code: "MALFORMED_BODY", message: "The request body is not valid JSON" };
const ALREADY_EXISTS = { code: "WANTED_ITEM_ALREADY_EXISTS", message: "The account already wants the item" };
const NO_CHANGES = { code: "EMPTY_WANTED_ITEM_CHANGES", message: "A wanted item edit needs a max for" };
const DEFAULT_FORECAST_MONTHS = 12;
const BALANCE_UNKNOWN = { code: "ACCOUNT_BALANCE_UNKNOWN", message: "The bot doesn't know the account's balance yet" };
const QUERY_KEYS = ["page", "pageSize", "sort", "order", "enabled", "q"] as const;

const defaultWantedItems = (accounts: ReadonlyArray<MockAccount>) =>
    Object.fromEntries(accounts.slice(0, 1).map(({ id }) => [id, createMockWantedItems()]));

const readQuery = (
    read: (key: (typeof QUERY_KEYS)[number]) => string | null,
    names: Array<string>,
): MockWantedItemsQuery => ({
    ...(Object.fromEntries(
        QUERY_KEYS.map((key) => [key, read(key)]).filter(([, value]) => value !== null),
    ) as MockWantedItemsQuery),
    ...(names.length > 0 && { names }),
});

const readCurrency = (value: string | null): Currency | null => (isCurrency(value) ? value : null);

const nameCurrency = (currency: Currency | null) => (currency ? { currency } : {});

const hasNoChanges = ({ maxFor }: MockWantedItemChanges) => !maxFor;

const findNonPositiveValue = ({ maxFor }: MockWantedItemChanges) =>
    maxFor?.type === "value" && maxFor.value <= 0 ? maxFor.value : null;

const nonPositiveValue = (value: number) => ({
    code: "NON_POSITIVE_MAX_VALUE",
    message: `The max value "${value}" must be above zero coin cents`,
});

export function createMockBotApiHandlers(baseUrl: string, data: MockBotApiData = {}) {
    const http = createOpenApiHttp<paths>({ baseUrl });
    const accounts = data.accounts ?? MOCK_ACCOUNT_EXAMPLES;
    const itemsByAccount = new Map(Object.entries(data.wantedItems ?? defaultWantedItems(accounts)));
    const itemsOf = (accountId: string) => itemsByAccount.get(accountId) ?? [];
    const catalog = data.catalog ?? createMockCatalog();
    const tradeRecords = data.tradeRecords ?? createMockTradeRecords(catalog);
    const wait = () => delay(data.latencyMs ?? 0);
    const isWanted = (accountId: string, name: string) => itemsOf(accountId).some((item) => item.name === name);
    const findInCatalog = (name: string) => catalog.find(({ marketHashName }) => marketHashName === name);

    return [
        ...createMockAuthHandlers(baseUrl, data.session ?? createMockSession(), wait),
        ...createMockBiddingHandlers(baseUrl, data.biddingPauses ?? createMockBiddingPauses(), wait),
        http.get("/accounts", async ({ query, response }) => {
            await wait();
            const currency = readCurrency(query.get("currency"));
            const items = currency ? accounts.map((account) => convertMockAccount(account, currency)) : [...accounts];
            return response(200).json({ items, ...nameCurrency(currency) });
        }),
        http.get("/accounts/{accountId}/wanted-items", async ({ params, query, response }) => {
            await wait();
            const page = listMockWantedItems(
                itemsOf(params.accountId),
                readQuery((key) => query.get(key), query.getAll("names")),
            );
            const currency = readCurrency(query.get("currency"));
            const items = currency ? page.items.map((item) => convertMockWantedItem(item, currency)) : page.items;
            return response(200).json({ ...page, items, ...nameCurrency(currency) });
        }),
        http.get("/trade-records", async ({ query, response }) => {
            await wait();
            const listQuery = readMockTradeRecordsQuery((key) => query.get(key));
            return response(200).json(
                listMockTradeRecords(tradeRecords, listQuery, readCurrency(query.get("currency"))),
            );
        }),
        http.get("/accounts/{accountId}/trade-records/summary", async ({ params, query, response }) => {
            await wait();
            const summary = summarizeMockTrades(
                tradeRecords,
                readMockDashboardPeriod(params.accountId, (key) => query.get(key)),
            );
            const currency = readCurrency(query.get("currency"));
            return response(200).json(currency ? SHOW_MOCK_DASHBOARD_IN.summary(summary, currency) : summary);
        }),
        http.get("/accounts/{accountId}/trade-records/profit-over-time", async ({ params, query, response }) => {
            await wait();
            const timeline = chartMockProfit(
                tradeRecords,
                readMockDashboardPeriod(params.accountId, (key) => query.get(key)),
            );
            const currency = readCurrency(query.get("currency"));
            return response(200).json(currency ? SHOW_MOCK_DASHBOARD_IN.profit(timeline, currency) : timeline);
        }),
        http.get("/accounts/{accountId}/trade-records/capital-forecast", async ({ params, query, response }) => {
            await wait();
            const account = accounts.find(({ id }) => id === params.accountId);
            if (!account) return response(404).json(BALANCE_UNKNOWN);
            const forecast = forecastMockCapital(
                tradeRecords,
                readMockDashboardPeriod(params.accountId, (key) => query.get(key)),
                {
                    freeBalanceCents: account.balance.available,
                    months: Number(query.get("months") ?? DEFAULT_FORECAST_MONTHS),
                    now: new Date(),
                },
            );
            const currency = readCurrency(query.get("currency"));
            return response(200).json(currency ? SHOW_MOCK_DASHBOARD_IN.forecast(forecast, currency) : forecast);
        }),
        http.get("/catalog/items", async ({ query, response }) => {
            await wait();
            const found = searchMockCatalog(catalog, {
                q: query.get("q"),
                page: query.get("page"),
                pageSize: query.get("pageSize"),
            });
            return response(200).json(found);
        }),
        http.get("/catalog/items/wears", async ({ query, response }) => {
            await wait();
            return response(200).json(listMockCatalogWears(catalog, query.get("marketHashName")));
        }),
        http.post("/accounts/{accountId}/wanted-items", async ({ params, request, response }) => {
            await wait();
            const body = await request.json();
            if (!body) return response(400).json(MALFORMED_BODY);
            if (isWanted(params.accountId, body.name)) return response(409).json(ALREADY_EXISTS);
            const added = toMockWantedItem(body, findInCatalog(body.name), new Date().toISOString());
            itemsByAccount.set(params.accountId, [added, ...itemsOf(params.accountId)]);
            return response(200).empty();
        }),
        http.delete("/accounts/{accountId}/wanted-items/{name}", async ({ params, response }) => {
            await wait();
            if (!isWanted(params.accountId, params.name)) return response(404).json(NOT_FOUND);
            itemsByAccount.set(
                params.accountId,
                itemsOf(params.accountId).filter(({ name }) => name !== params.name),
            );
            return response(200).empty();
        }),
        http.patch("/accounts/{accountId}/wanted-items/{name}", async ({ params, request, response }) => {
            await wait();
            const body = await request.json();
            if (!body) return response(400).json(MALFORMED_BODY);
            if (!isWanted(params.accountId, params.name)) return response(404).json(NOT_FOUND);
            if (hasNoChanges(body)) return response(422).json(NO_CHANGES);
            const badValue = findNonPositiveValue(body);
            if (badValue !== null) return response(422).json(nonPositiveValue(badValue));
            itemsByAccount.set(
                params.accountId,
                itemsOf(params.accountId).map((item) =>
                    item.name === params.name ? editMockWantedItem(item, body) : item,
                ),
            );
            return response(200).empty();
        }),
        http.patch("/accounts/{accountId}/wanted-items/{name}/enabled", async ({ params, request, response }) => {
            await wait();
            const body = await request.json();
            const items = itemsOf(params.accountId);
            if (!body || !items.some(({ name }) => name === params.name)) return response(404).json(NOT_FOUND);
            const { enabled } = body;
            itemsByAccount.set(
                params.accountId,
                items.map((item) => (item.name === params.name ? { ...item, enabled } : item)),
            );
            return response(200).empty();
        }),
    ];
}
