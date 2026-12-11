import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { HTTP_SERVER } from "@/packages/external/di/packages.identifiers";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { TradeRecordOpenedEvent } from "@/contexts/trade-records/domain/trade-record/events/trade-record-opened.event";
import { creditedTrade } from "../../application/__builders__/trade-ledger.builder";
import { saved } from "../../application/__builders__/saved-trade-record.builder";
import { recordPath, startTradeRecordsApi } from "./__builders__/trade-records-api.builder";

const GET = "GET";
const PURCHASE_ID = 1001;
const CREDITED_CENTS = 1500;
const UNKNOWN_ID = "0193a0a0-0000-7000-8000-00000000dead";
const NOT_AN_ID = "first-trade";

const show = async (tradeRecordId: string) => {
    const api = await startTradeRecordsApi(container);
    return api.send(GET, `${recordPath(tradeRecordId)}/timeline`);
};

let container: Container;

describe("GetTradeRecordHttpController", () => {
    beforeEach(() => {
        container = testContainer();
    });

    afterEach(async () => {
        await container.get(HTTP_SERVER).close();
    });

    it("Should answer the record and its timeline", async () => {
        const record = await saved(
            container,
            creditedTrade({ purchaseId: PURCHASE_ID, creditedCents: CREDITED_CENTS }),
        );
        const tradeRecordId = record.getId().getValue();

        const { body } = await show(tradeRecordId);

        const detail = JSON.parse(body);
        expect({ id: detail.record.id, first: detail.timeline[0].event }).toEqual({
            id: tradeRecordId,
            first: TradeRecordOpenedEvent.EVENT_NAME,
        });
    });

    it("Should answer not found for a record that doesn't exist", async () => {
        const { status } = await show(UNKNOWN_ID);

        expect(status).toBe(HttpStatus.NOT_FOUND);
    });

    it("Should answer bad request when the id is not a trade record id", async () => {
        const { status } = await show(NOT_AN_ID);

        expect(status).toBe(HttpStatus.BAD_REQUEST);
    });
});
