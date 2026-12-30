import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { Account } from "@/contexts/trading/bidding/domain/account/account";
import {
    ACCOUNT_REPOSITORY,
    BIDDING_CLOCK,
    BIDDING_PAUSE_DAO,
} from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import {
    PAUSED_NOT_BOOLEAN,
    UNKNOWN_ACCOUNT,
} from "@/contexts/trading/bidding/infrastructure/docs/bidding-pause.error-examples";
import { HTTP_SERVER } from "@/packages/external/di/packages.identifiers";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { biddingPath, startWantedItemsApi } from "./__builders__/wanted-items-api.builder";

const ACCOUNT_ID = 1;
const UNKNOWN_ACCOUNT_ID = 9000003;
const PATCH = "PATCH";
const GET = "GET";
const RUNNING = { paused: false, since: null };
const DATABASE_FAILURE = "database is locked";

const read = async () => JSON.parse((await api.send(GET, biddingPath(ACCOUNT_ID))).body);

let container: Container;
let api: Awaited<ReturnType<typeof startWantedItemsApi>>;

describe("ToggleBiddingHttpController", () => {
    beforeEach(async () => {
        container = testContainer();
        await container
            .get(ACCOUNT_REPOSITORY)
            .save(Account.sync({ id: ACCOUNT_ID, name: "Sample main", totalAmount: 0 }));
        api = await startWantedItemsApi(container);
    });

    afterEach(async () => {
        await container.get(HTTP_SERVER).close();
    });

    it("Should pause the bidding and say since when", async () => {
        const response = await api.send(PATCH, biddingPath(ACCOUNT_ID), { paused: true });

        expect(response).toEqual({ status: HttpStatus.OK, body: "" });
        expect(await read()).toEqual({ paused: true, since: container.get(BIDDING_CLOCK).now() });
    });

    it("Should resume the bidding", async () => {
        await api.send(PATCH, biddingPath(ACCOUNT_ID), { paused: true });

        await api.send(PATCH, biddingPath(ACCOUNT_ID), { paused: false });

        expect(await read()).toEqual(RUNNING);
    });

    it("Should answer an error and change nothing when the pause can't be saved", async () => {
        jest.spyOn(container.get(BIDDING_PAUSE_DAO), "upsert").mockRejectedValue(new Error(DATABASE_FAILURE));

        const response = await api.send(PATCH, biddingPath(ACCOUNT_ID), { paused: true });

        expect(response.status).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
        expect(await read()).toEqual(RUNNING);
    });

    it("Should answer not found for an account it doesn't know", async () => {
        const { status, body } = await api.send(PATCH, biddingPath(UNKNOWN_ACCOUNT_ID), { paused: true });

        expect({ status, body: JSON.parse(body) }).toEqual({
            status: HttpStatus.NOT_FOUND,
            body: UNKNOWN_ACCOUNT.value,
        });
    });

    it("Should answer bad request when paused is not a boolean", async () => {
        const { status, body } = await api.send(PATCH, biddingPath(ACCOUNT_ID), { paused: "yes" });

        expect({ status, body: JSON.parse(body) }).toEqual({
            status: HttpStatus.BAD_REQUEST,
            body: PAUSED_NOT_BOOLEAN.value,
        });
    });
});
