import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { HTTP_SERVER } from "@/packages/external/di/packages.identifiers";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { listedRecord } from "../../domain/trade-record/__builders__/trade-record.builder";
import { projectionOf, saved } from "../../application/__builders__/saved-trade-record.builder";
import { recordPath, startTradeRecordsApi } from "./__builders__/trade-records-api.builder";

const PUT = "PUT";
const NOTES = "Bought by hand during the sale";
const UNKNOWN_ID = "0193a0a0-0000-7000-8000-00000000dead";

const writeNotes = async (tradeRecordId: string, body: unknown) => {
    const api = await startTradeRecordsApi(container);
    return api.send(PUT, `${recordPath(tradeRecordId)}/notes`, body);
};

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

    it("Should answer not found for a record that doesn't exist", async () => {
        const { status } = await writeNotes(UNKNOWN_ID, { notes: NOTES });

        expect(status).toBe(HttpStatus.NOT_FOUND);
    });
});
