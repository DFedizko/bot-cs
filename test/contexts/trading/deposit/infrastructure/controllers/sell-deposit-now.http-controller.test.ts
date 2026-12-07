import type { Container } from "inversify";
import { HTTP_SERVER } from "@/packages/external/di/packages.identifiers";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { depositTestContainer } from "../../__builders__/deposit-test-container.builder";
import { DEPOSITOR_ACCOUNT_ID } from "../../external/ws/csgoempire/csg-deposit.ws-client.fake-adapter";
import { activeDeposit, DEPOSIT_ID } from "../../external/http/csgoempire/__mocks__/active-trades.mock";
import { depositPath, startDepositsApi } from "./__builders__/deposits-api.builder";

const POST = "POST";
const LISTED = activeDeposit({ status: 2, status_message: "Processing" });
const WITH_BIDS = activeDeposit({ metadata: { ...activeDeposit().metadata, auction_number_of_bids: 2 } });

let container: Container;

describe("SellDepositNowHttpController", () => {
    afterEach(async () => {
        await container.get(HTTP_SERVER).close();
    });

    it("Should sell an auction with bids now", async () => {
        container = depositTestContainer({ deposits: [WITH_BIDS] });
        const api = await startDepositsApi(container);

        const response = await api.send(POST, `${depositPath(DEPOSITOR_ACCOUNT_ID, DEPOSIT_ID)}/sell`);

        expect(response.status).toBe(HttpStatus.OK);
    });

    it("Should answer unprocessable for an auction without bids", async () => {
        container = depositTestContainer({ deposits: [LISTED] });
        const api = await startDepositsApi(container);

        const response = await api.send(POST, `${depositPath(DEPOSITOR_ACCOUNT_ID, DEPOSIT_ID)}/sell`);

        expect(response.status).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
    });
});
