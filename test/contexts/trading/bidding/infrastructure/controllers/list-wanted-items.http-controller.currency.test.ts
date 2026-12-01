import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { HTTP_SERVER, QUERY_BUS } from "@/packages/external/di/packages.identifiers";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { DEFAULT_WANTED_ITEMS_SORT } from "@/contexts/trading/bidding/application/list-wanted-items/list-wanted-items.query";
import { ListWantedItemsQuery } from "@/contexts/trading/bidding/application/list-wanted-items/list-wanted-items.query";
import { UserCurrency } from "@/contexts/trading/bidding/application/user-currency";
import { UNKNOWN_CURRENCY } from "@/contexts/trading/bidding/infrastructure/docs/currency.error-examples";
import { itemsPath, startWantedItemsApi } from "./__builders__/wanted-items-api.builder";

const ACCOUNT_ID = 1;
const GET = "GET";

let container: Container;

describe("ListWantedItemsHttpController", () => {
    beforeEach(() => {
        container = testContainer();
    });

    afterEach(async () => {
        await container.get(HTTP_SERVER).close();
    });

    describe("Currency", () => {
        it("Should ask the query bus with the asked currency", async () => {
            const askSpy = jest.spyOn(container.get(QUERY_BUS), "ask");
            const api = await startWantedItemsApi(container);

            await api.send(GET, `${itemsPath(ACCOUNT_ID)}?currency=EUR`);

            expect(askSpy).toHaveBeenCalledWith(
                new ListWantedItemsQuery({
                    accountId: ACCOUNT_ID,
                    sort: DEFAULT_WANTED_ITEMS_SORT,
                    currency: UserCurrency.EUR,
                }),
            );
        });

        it("Should answer bad request for a currency the bot doesn't show", async () => {
            const api = await startWantedItemsApi(container);

            const response = await api.send(GET, `${itemsPath(ACCOUNT_ID)}?currency=usd`);

            expect({ ...response, body: JSON.parse(response.body) }).toEqual({
                status: HttpStatus.BAD_REQUEST,
                body: UNKNOWN_CURRENCY.value,
            });
        });
    });
});
