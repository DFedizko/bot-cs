import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { HTTP_SERVER } from "@/packages/external/di/packages.identifiers";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { ConcurrencyConflictError } from "@/packages/error/concurrency-conflict.error";
import { TRADE_RECORD_REPOSITORY } from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { listedRecord } from "../../domain/trade-record/__builders__/trade-record.builder";
import { projectionOf, saved } from "../../application/__builders__/saved-trade-record.builder";
import { recordPath, startTradeRecordsApi } from "./__builders__/trade-records-api.builder";

const PUT = "PUT";
const NEW_COST_CENTS = 900;
const NEGATIVE_CENTS = -1;
const FRACTION_OF_CENTS = 9.5;
const CONFLICTING_VERSION = 1;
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

    it("Should retry an edit that lost a race with another write", async () => {
        const tradeRecordId = await savedRecordId();
        const conflict = new ConcurrencyConflictError(tradeRecordId, CONFLICTING_VERSION);
        jest.spyOn(container.get(TRADE_RECORD_REPOSITORY), "save").mockRejectedValueOnce(conflict);

        const { status } = await setCost(tradeRecordId, { purchaseCents: NEW_COST_CENTS });

        expect(status).toBe(HttpStatus.OK);
    });

    it("Should answer conflict while other writes keep winning the race", async () => {
        const tradeRecordId = await savedRecordId();
        const conflict = new ConcurrencyConflictError(tradeRecordId, CONFLICTING_VERSION);
        jest.spyOn(container.get(TRADE_RECORD_REPOSITORY), "save").mockRejectedValue(conflict);

        const { status } = await setCost(tradeRecordId, { purchaseCents: NEW_COST_CENTS });

        expect(status).toBe(HttpStatus.CONFLICT);
    });

    it("Should answer not found for a record that doesn't exist", async () => {
        const { status } = await setCost(UNKNOWN_ID, { purchaseCents: NEW_COST_CENTS });

        expect(status).toBe(HttpStatus.NOT_FOUND);
    });
});
