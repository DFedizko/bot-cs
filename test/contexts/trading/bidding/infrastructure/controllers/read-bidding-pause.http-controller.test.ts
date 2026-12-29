import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { Account } from "@/contexts/trading/bidding/domain/account/account";
import { ACCOUNT_REPOSITORY } from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import {
    ACCOUNT_ID_NOT_DIGITS,
    UNKNOWN_ACCOUNT,
} from "@/contexts/trading/bidding/infrastructure/docs/bidding-pause.error-examples";
import { HTTP_SERVER } from "@/packages/external/di/packages.identifiers";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { biddingPath, startWantedItemsApi } from "./__builders__/wanted-items-api.builder";

const ACCOUNT_ID = 1;
const UNKNOWN_ACCOUNT_ID = 9000003;

const read = async (accountId: number | string) => {
    const api = await startWantedItemsApi(container);
    const { status, body } = await api.send("GET", biddingPath(accountId));
    return { status, body: JSON.parse(body) };
};

let container: Container;

describe("ReadBiddingPauseHttpController", () => {
    beforeEach(async () => {
        container = testContainer();
        await container
            .get(ACCOUNT_REPOSITORY)
            .save(Account.sync({ id: ACCOUNT_ID, name: "Sample main", totalAmount: 0 }));
    });

    afterEach(async () => {
        await container.get(HTTP_SERVER).close();
    });

    it("Should say that bidding isn't paused", async () => {
        const response = await read(ACCOUNT_ID);

        expect(response).toEqual({ status: HttpStatus.OK, body: { paused: false, since: null } });
    });

    it("Should answer not found for an account it doesn't know", async () => {
        const response = await read(UNKNOWN_ACCOUNT_ID);

        expect(response).toEqual({ status: HttpStatus.NOT_FOUND, body: UNKNOWN_ACCOUNT.value });
    });

    it("Should answer bad request for an account id that is not a number", async () => {
        const response = await read("main");

        expect(response).toEqual({ status: HttpStatus.BAD_REQUEST, body: ACCOUNT_ID_NOT_DIGITS.value });
    });
});
