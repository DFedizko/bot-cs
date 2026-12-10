import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { HTTP_SERVER } from "@/packages/external/di/packages.identifiers";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { listedRecord } from "../../domain/trade-record/__builders__/trade-record.builder";
import { projectionOf, saved } from "../../application/__builders__/saved-trade-record.builder";
import { recordPath, startTradeRecordsApi } from "./__builders__/trade-records-api.builder";

const PUT = "PUT";
const NEW_COST_CENTS = 900;
const NEGATIVE_CENTS = -1;
const FRACTION_OF_CENTS = 9.5;
const UNKNOWN_ID = "0193a0a0-0000-7000-8000-00000000dead";

const costPath = (tradeRecordId: string) => `${recordPath(tradeRecordId)}/cost`;

const setCost = async (tradeRecordId: string, body: unknown) => {
    const api = await startTradeRecordsApi(container);
    return api.send(PUT, costPath(tradeRecordId), body);
};

const savedRecordId = async () => (await saved(container, listedRecord())).getId().getValue();

let container: Container;

describe("SetTradeRecordCostHttpController", () => {
    beforeEach(() => {
        container = testContainer();
    });

    afterEach(async () => {
        await container.get(HTTP_SERVER).close();
    });

    it("Should record the cost the person sets", async () => {
        const tradeRecordId = await savedRecordId();

        const response = await setCost(tradeRecordId, { purchaseCents: NEW_COST_CENTS });

        const [row] = await projectionOf(container);
        expect({ status: response.status, cost: row?.purchaseCents }).toEqual({
            status: HttpStatus.OK,
            cost: NEW_COST_CENTS,
        });
    });

    it("Should answer unprocessable for a negative cost", async () => {
        const tradeRecordId = await savedRecordId();

        const { status } = await setCost(tradeRecordId, { purchaseCents: NEGATIVE_CENTS });

        expect(status).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
    });

    it("Should answer bad request when the cost is not whole coin cents", async () => {
        const tradeRecordId = await savedRecordId();

        const { status } = await setCost(tradeRecordId, { purchaseCents: FRACTION_OF_CENTS });

        expect(status).toBe(HttpStatus.BAD_REQUEST);
    });

    it("Should answer not found for a record that doesn't exist", async () => {
        const { status } = await setCost(UNKNOWN_ID, { purchaseCents: NEW_COST_CENTS });

        expect(status).toBe(HttpStatus.NOT_FOUND);
    });
});
