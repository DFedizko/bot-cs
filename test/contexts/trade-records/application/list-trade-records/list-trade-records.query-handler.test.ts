import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { QUERY_BUS } from "@/packages/external/di/packages.identifiers";
import { DEFAULT_PAGE_SIZE, FIRST_PAGE } from "@/packages/building-blocks/pagination";
import { ASCENDING, DESCENDING } from "@/packages/building-blocks/sort";
import { ListTradeRecordsQuery } from "@/contexts/trade-records/application/list-trade-records/list-trade-records.query";
import { TradeRecordOrigin } from "@/contexts/trade-records/domain/trade-record/trade-record-origin";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import { CycleReturn } from "@/contexts/trade-records/domain/trade-metrics/cycle-return";
import {
    ACCOUNT_ID,
    BOUGHT_AT,
    CREDITED_AT,
    MARKET_HASH_NAME,
    PURCHASE_CENTS,
} from "../../domain/trade-record/__builders__/trade-record-history.builder";
import { creditedTrade, manualPurchase, savedLedger } from "../__builders__/trade-ledger.builder";

const HOUR_MS = 3_600_000;
const BASIS_POINTS = 10_000;
const SMALL_WIN_ID = 1001;
const BIG_WIN_ID = 1002;
const MANUAL_ID = 1003;
const OTHER_NAME = "M4A4 | Howl (Factory New)";
const OTHER_ACCOUNT_ID = 999;
const SMALL_WIN_CENTS = 1100;
const BIG_WIN_CENTS = 1500;
const ONE_PER_PAGE = 1;
const SECOND_PAGE = 2;
const SEARCHED_PART = "hOwL (fact";
const LIKE_WILDCARD = "%";

const ledger = () =>
    savedLedger(container, [
        creditedTrade({ purchaseId: SMALL_WIN_ID, creditedCents: SMALL_WIN_CENTS }),
        creditedTrade({
            purchaseId: BIG_WIN_ID,
            creditedCents: BIG_WIN_CENTS,
            marketHashName: OTHER_NAME,
            boughtAt: BOUGHT_AT + HOUR_MS,
        }),
        manualPurchase(MANUAL_ID, BOUGHT_AT - HOUR_MS),
    ]);

const ask = (props: ConstructorParameters<typeof ListTradeRecordsQuery>[0] = {}) =>
    container.get(QUERY_BUS).ask(new ListTradeRecordsQuery(props));

const purchaseIds = async (props: ConstructorParameters<typeof ListTradeRecordsQuery>[0]) =>
    (await ask(props)).items.map(({ purchaseId }) => purchaseId);

let container: Container;

describe("ListTradeRecordsQueryHandler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should list the newest purchase first, with the page and how many match", async () => {
        await ledger();

        const page = await ask();

        expect({ ...page, items: page.items.map(({ purchaseId }) => purchaseId) }).toEqual({
            items: [BIG_WIN_ID, SMALL_WIN_ID, MANUAL_ID],
            page: FIRST_PAGE,
            pageSize: DEFAULT_PAGE_SIZE,
            total: 3,
        });
    });

    it("Should show a credited trade's amounts in coin cents, its metrics and its times", async () => {
        await ledger();

        const { items } = await ask({ filters: { marketHashName: OTHER_NAME } });

        expect(items[0]).toMatchObject({
            accountId: ACCOUNT_ID,
            status: TradeRecordStatus.CREDITED,
            origin: TradeRecordOrigin.BOT,
            purchaseCents: PURCHASE_CENTS,
            creditedCents: BIG_WIN_CENTS,
            profitCents: BIG_WIN_CENTS - PURCHASE_CENTS,
            returnBps: ((BIG_WIN_CENTS - PURCHASE_CENTS) * BASIS_POINTS) / PURCHASE_CENTS,
            boughtAt: new Date(BOUGHT_AT + HOUR_MS).toISOString(),
            creditedAt: new Date(CREDITED_AT).toISOString(),
        });
    });

    it("Should leave the daily and annualized returns out unless asked", async () => {
        await ledger();

        const { items } = await ask();

        expect(items.some((item) => "dailyReturnPpm" in item || "annualizedReturnPpm" in item)).toBe(false);
    });

    it("Should include the daily return and the annualized return derived from it", async () => {
        await ledger();

        const { items } = await ask({
            include: ["dailyReturn", "annualizedReturn"],
            filters: { marketHashName: OTHER_NAME },
        });

        const [{ dailyReturnPpm, annualizedReturnPpm }] = items;
        expect(annualizedReturnPpm).toBe(CycleReturn.ofDaily(dailyReturnPpm as number).toAnnualizedPartsPerMillion());
    });

    it("Should give no returns to a trade not credited yet", async () => {
        await ledger();

        const { items } = await ask({
            include: ["dailyReturn", "annualizedReturn"],
            filters: { origin: TradeRecordOrigin.MANUAL },
        });

        expect(items[0]).toMatchObject({ dailyReturnPpm: null, annualizedReturnPpm: null });
    });

    it("Should filter by status", async () => {
        await ledger();

        const ids = await purchaseIds({ filters: { status: TradeRecordStatus.BOUGHT } });

        expect(ids).toEqual([MANUAL_ID]);
    });

    it("Should filter by account", async () => {
        await ledger();

        const ids = await purchaseIds({ filters: { accountId: OTHER_ACCOUNT_ID } });

        expect(ids).toEqual([]);
    });

    it("Should filter by market name", async () => {
        await ledger();

        const ids = await purchaseIds({ filters: { marketHashName: MARKET_HASH_NAME } });

        expect(ids).toEqual([SMALL_WIN_ID, MANUAL_ID]);
    });

    it("Should search the market name for a part of it, whatever its case", async () => {
        await ledger();

        const ids = await purchaseIds({ filters: { search: SEARCHED_PART } });

        expect(ids).toEqual([BIG_WIN_ID]);
    });

    it("Should take a search's wildcard characters literally", async () => {
        await ledger();

        const ids = await purchaseIds({ filters: { search: LIKE_WILDCARD } });

        expect(ids).toEqual([]);
    });

    it("Should sort by return, the highest first, trades without one last", async () => {
        await ledger();

        const ids = await purchaseIds({ sort: { field: "return", order: DESCENDING } });

        expect(ids).toEqual([BIG_WIN_ID, SMALL_WIN_ID, MANUAL_ID]);
    });

    it("Should sort by daily return, the lowest first, trades without one last", async () => {
        await ledger();

        const ids = await purchaseIds({ sort: { field: "dailyReturn", order: ASCENDING } });

        expect(ids).toEqual([SMALL_WIN_ID, BIG_WIN_ID, MANUAL_ID]);
    });

    it("Should read the page asked for", async () => {
        await ledger();

        const ids = await purchaseIds({ page: SECOND_PAGE, pageSize: ONE_PER_PAGE });

        expect(ids).toEqual([SMALL_WIN_ID]);
    });
});
