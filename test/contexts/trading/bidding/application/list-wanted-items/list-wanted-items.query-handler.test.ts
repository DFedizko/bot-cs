import type { Container } from "inversify";
import {
    maxForPercentage,
    maxForValue,
} from "@/contexts/trading/bidding/domain/wanted-item/__builders__/max-for.builder";
import { UserCurrency } from "@/contexts/trading/bidding/application/user-currency";
import { testContainer } from "@/__builders__/test-container.builder";
import { QUERY_BUS } from "@/packages/external/di/packages.identifiers";
import { DEFAULT_PAGE_SIZE, FIRST_PAGE } from "@/packages/building-blocks/pagination";
import { ListWantedItemsQuery } from "@/contexts/trading/bidding/application/list-wanted-items/list-wanted-items.query";
import {
    LIST_WANTED_ITEMS_HANDLER,
    WANTED_ITEMS_DAO,
} from "@/contexts/trading/bidding/external/di/bidding.identifiers";

const ACCOUNT_ID = 1;
const PAGE = 2;
const PAGE_SIZE = 5;

const ASIIMOV_PAGE = {
    items: [
        {
            name: "AWP | Asiimov (Field-Tested)",
            maxFor: maxForPercentage("-3"),
            criteria: [],
            enabled: true,
            addedAt: "2026-11-20T14:03:00.000Z",
            catalog: null,
        },
    ],
    page: FIRST_PAGE,
    pageSize: DEFAULT_PAGE_SIZE,
    total: 1,
    counts: { all: 1, enabled: 1, disabled: 0 },
};

const COIN_MAX_VALUE = 19400;
const EUR_MAX_VALUE = 10898;

const redlinePage = (value: number) => ({
    ...ASIIMOV_PAGE,
    items: [{ ...ASIIMOV_PAGE.items[0], name: "AK-47 | Redline (Field-Tested)", maxFor: maxForValue(value) }],
});

let container: Container;

describe("ListWantedItemsQueryHandler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should answer with the page the DAO reads", async () => {
        jest.spyOn(container.get(WANTED_ITEMS_DAO), "list").mockResolvedValue(ASIIMOV_PAGE);

        const response = await container
            .get(LIST_WANTED_ITEMS_HANDLER)
            .handle(new ListWantedItemsQuery({ accountId: ACCOUNT_ID }));

        expect(response).toEqual(ASIIMOV_PAGE);
    });

    it("Should read the first page of every item of the account, newest first, when nothing else is asked", async () => {
        const listSpy = jest.spyOn(container.get(WANTED_ITEMS_DAO), "list").mockResolvedValue(ASIIMOV_PAGE);

        await container.get(LIST_WANTED_ITEMS_HANDLER).handle(new ListWantedItemsQuery({ accountId: ACCOUNT_ID }));

        expect(listSpy).toHaveBeenCalledWith(
            { accountId: ACCOUNT_ID, filters: undefined, sort: { field: "addedAt", order: "desc" } },
            { page: FIRST_PAGE, pageSize: DEFAULT_PAGE_SIZE },
        );
    });

    it("Should read the asked page of the items with the asked filters and sort", async () => {
        const listSpy = jest.spyOn(container.get(WANTED_ITEMS_DAO), "list").mockResolvedValue(ASIIMOV_PAGE);
        const query = new ListWantedItemsQuery({
            accountId: ACCOUNT_ID,
            page: PAGE,
            pageSize: PAGE_SIZE,
            sort: { field: "name", order: "desc" },
            filters: { enabled: false },
        });

        await container.get(LIST_WANTED_ITEMS_HANDLER).handle(query);

        expect(listSpy).toHaveBeenCalledWith(
            { accountId: ACCOUNT_ID, filters: { enabled: false }, sort: { field: "name", order: "desc" } },
            { page: PAGE, pageSize: PAGE_SIZE },
        );
    });

    it("Should be asked through the query bus", async () => {
        jest.spyOn(container.get(WANTED_ITEMS_DAO), "list").mockResolvedValue(ASIIMOV_PAGE);

        const response = await container.get(QUERY_BUS).ask(new ListWantedItemsQuery({ accountId: ACCOUNT_ID }));

        expect(response).toEqual(ASIIMOV_PAGE);
    });

    describe("Currency", () => {
        it("Should show a max value in the asked currency", async () => {
            jest.spyOn(container.get(WANTED_ITEMS_DAO), "list").mockResolvedValue(redlinePage(COIN_MAX_VALUE));

            const response = await container
                .get(LIST_WANTED_ITEMS_HANDLER)
                .handle(new ListWantedItemsQuery({ accountId: ACCOUNT_ID, currency: UserCurrency.EUR }));

            expect(response).toEqual({ ...redlinePage(EUR_MAX_VALUE), currency: UserCurrency.EUR });
        });

        it("Should keep a max percentage as it is in any currency", async () => {
            jest.spyOn(container.get(WANTED_ITEMS_DAO), "list").mockResolvedValue(ASIIMOV_PAGE);

            const response = await container
                .get(LIST_WANTED_ITEMS_HANDLER)
                .handle(new ListWantedItemsQuery({ accountId: ACCOUNT_ID, currency: UserCurrency.GBP }));

            expect(response).toEqual({ ...ASIIMOV_PAGE, currency: UserCurrency.GBP });
        });
    });
});
