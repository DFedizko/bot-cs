import type { Container } from "inversify";
import { HTTP_SERVER } from "@/packages/external/di/packages.identifiers";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { depositTestContainer } from "../../__builders__/deposit-test-container.builder";
import { DEPOSITOR_ACCOUNT_ID } from "../../external/ws/csgoempire/csg-deposit.ws-client.fake-adapter";
import { DEPOSIT_ID } from "../../external/http/csgoempire/__mocks__/active-trades.mock";
import { depositsPath, startDepositsApi } from "./__builders__/deposits-api.builder";

const GET = "GET";

let container: Container;

describe("ListDepositsHttpController", () => {
    afterEach(async () => {
        await container.get(HTTP_SERVER).close();
    });

    it("Should answer the page of active deposits", async () => {
        container = depositTestContainer();
        const api = await startDepositsApi(container);

        const response = await api.send(GET, depositsPath(DEPOSITOR_ACCOUNT_ID));

        expect(JSON.parse(response.body)).toMatchObject({ items: [{ depositId: DEPOSIT_ID }], total: 1 });
    });

    it("Should answer service unavailable when CSGOEmpire fails", async () => {
        container = depositTestContainer({ failure: "rate-limited" });
        const api = await startDepositsApi(container);

        const response = await api.send(GET, depositsPath(DEPOSITOR_ACCOUNT_ID));

        expect(response.status).toBe(HttpStatus.SERVICE_UNAVAILABLE);
    });
});
