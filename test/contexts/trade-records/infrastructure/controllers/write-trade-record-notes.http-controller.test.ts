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
const NOTES = "Bought by hand during the sale";
const CONFLICTING_VERSION = 1;
const UNKNOWN_ID = "0193a0a0-0000-7000-8000-00000000dead";

const writeNotes = async (tradeRecordId: string, body: unknown) => {
    const api = await startTradeRecordsApi(container);
    return api.send(PUT, `${recordPath(tradeRecordId)}/notes`, body);
};

const savedRecordId = async () => (await saved(container, listedRecord())).getId().getValue();

let container: Container;

describe("WriteTradeRecordNotesHttpController", () => {
    beforeEach(() => {
        container = testContainer();
    });

    afterEach(async () => {
        await container.get(HTTP_SERVER).close();
    });

    it("Should keep the notes the person writes", async () => {
        const tradeRecordId = (await saved(container, listedRecord())).getId().getValue();

        const response = await writeNotes(tradeRecordId, { notes: NOTES });

        const [row] = await projectionOf(container);
        expect({ status: response.status, notes: row?.notes }).toEqual({ status: HttpStatus.OK, notes: NOTES });
    });

    it("Should answer bad request when the notes are missing", async () => {
        const tradeRecordId = (await saved(container, listedRecord())).getId().getValue();

        const { status } = await writeNotes(tradeRecordId, {});

        expect(status).toBe(HttpStatus.BAD_REQUEST);
    });

    it("Should retry an edit that lost a race with another write", async () => {
        const tradeRecordId = await savedRecordId();
        const conflict = new ConcurrencyConflictError(tradeRecordId, CONFLICTING_VERSION);
        jest.spyOn(container.get(TRADE_RECORD_REPOSITORY), "save").mockRejectedValueOnce(conflict);

        const { status } = await writeNotes(tradeRecordId, { notes: NOTES });

        expect(status).toBe(HttpStatus.OK);
    });

    it("Should answer conflict while other writes keep winning the race", async () => {
        const tradeRecordId = await savedRecordId();
        const conflict = new ConcurrencyConflictError(tradeRecordId, CONFLICTING_VERSION);
        jest.spyOn(container.get(TRADE_RECORD_REPOSITORY), "save").mockRejectedValue(conflict);

        const { status } = await writeNotes(tradeRecordId, { notes: NOTES });

        expect(status).toBe(HttpStatus.CONFLICT);
    });

    it("Should answer not found for a record that doesn't exist", async () => {
        const { status } = await writeNotes(UNKNOWN_ID, { notes: NOTES });

        expect(status).toBe(HttpStatus.NOT_FOUND);
    });
});
