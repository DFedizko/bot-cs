import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { HTTP_SERVER } from "@/packages/external/di/packages.identifiers";
import { DEFAULT_PAGE_SIZE, FIRST_PAGE } from "@/packages/building-blocks/pagination";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import {
    boughtAtPercentage,
    creditedTrade,
    manualPurchase,
    savedLedger,
} from "../../application/__builders__/trade-ledger.builder";
import {
    EMPTY_SEARCH,
    UNKNOWN_CURRENCY,
} from "@/contexts/trade-records/infrastructure/docs/trade-record.error-examples";
import { UserCurrency } from "@/contexts/shared-kernel/domain/user-currency";
import { startTradeRecordsApi, TRADE_RECORDS_PATH } from "./__builders__/trade-records-api.builder";

const GET = "GET";
const CREDITED_ID = 1001;
const MANUAL_ID = 1003;
const CREDITED_CENTS = 1500;
const BELOW_ID = 1004;
const BELOW_BPS = -600;
const ABOVE_ID = 1005;
const ABOVE_BPS = 842;
const ABSENT_NAME = "Howl";

const ledger = () =>
    savedLedger(container, [
        creditedTrade({ purchaseId: CREDITED_ID, creditedCents: CREDITED_CENTS }),
        manualPurchase(MANUAL_ID),
    ]);

const list = async (query: string) => {
    const api = await startTradeRecordsApi(container);
    const { status, body } = await api.send(GET, `${TRADE_RECORDS_PATH}${query}`);
    return { status, page: status === HttpStatus.OK ? JSON.parse(body) : body };
};

let container: Container;

describe("ListTradeRecordsHttpController", () => {
    beforeEach(() => {
        container = testContainer();
    });

    afterEach(async () => {
        await container.get(HTTP_SERVER).close();
    });

    it("Should answer a page of trade records with how many match", async () => {
        await ledger();

        const { page } = await list("");

        expect({ ...page, items: page.items.length }).toEqual({
            items: 2,
            page: FIRST_PAGE,
            pageSize: DEFAULT_PAGE_SIZE,
            total: 2,
        });
    });

    it("Should filter, sort and include the returns asked for", async () => {
        await ledger();

        const { page } = await list(
            `?status=${TradeRecordStatus.CREDITED}&sort=return&order=desc&include=dailyReturn,annualizedReturn`,
        );

        expect(page.items).toEqual([
            expect.objectContaining({
                purchaseId: CREDITED_ID,
                dailyReturnPpm: expect.any(Number),
                annualizedReturnPpm: expect.any(Number),
            }),
        ]);
    });

    it("Should sort by the percentage above recommended at purchase, unknown ones last", async () => {
        await savedLedger(container, [
            manualPurchase(MANUAL_ID),
            boughtAtPercentage(ABOVE_ID, ABOVE_BPS),
            boughtAtPercentage(BELOW_ID, BELOW_BPS),
        ]);

        const { page } = await list("?sort=aboveRecommended&order=asc");

        expect(page.items).toEqual([
            expect.objectContaining({ purchaseId: BELOW_ID, aboveRecommendedBps: BELOW_BPS }),
            expect.objectContaining({ purchaseId: ABOVE_ID, aboveRecommendedBps: ABOVE_BPS }),
            expect.objectContaining({ purchaseId: MANUAL_ID, aboveRecommendedBps: null }),
        ]);
    });

    it("Should search the market names for the text asked for", async () => {
        await ledger();

        const { page } = await list(`?search=${encodeURIComponent(ABSENT_NAME)}`);

        expect(page.total).toBe(0);
    });

    it("Should answer bad request for an empty search", async () => {
        const { status, page } = await list("?search=");

        expect({ status, body: JSON.parse(page) }).toEqual({
            status: HttpStatus.BAD_REQUEST,
            body: EMPTY_SEARCH.value,
        });
    });

    it("Should show the amounts in the currency asked for", async () => {
        await ledger();

        const { page } = await list(`?currency=${UserCurrency.EUR}`);

        expect(page.currency).toBe(UserCurrency.EUR);
    });

    it("Should answer bad request for a currency the bot doesn't show", async () => {
        const { status, page } = await list("?currency=eur");

        expect({ status, body: JSON.parse(page) }).toEqual({
            status: HttpStatus.BAD_REQUEST,
            body: UNKNOWN_CURRENCY.value,
        });
    });

    it("Should answer bad request for a return it doesn't know", async () => {
        const { status } = await list("?include=weeklyReturn");

        expect(status).toBe(HttpStatus.BAD_REQUEST);
    });

    it("Should answer bad request for an unknown status", async () => {
        const { status } = await list("?status=lost");

        expect(status).toBe(HttpStatus.BAD_REQUEST);
    });
});
