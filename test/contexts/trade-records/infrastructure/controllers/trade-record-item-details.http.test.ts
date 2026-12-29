import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { fullItemDetails, itemDetails } from "@/contexts/shared-kernel/domain/__builders__/item-details.builder";
import type { ItemDetails } from "@/contexts/shared-kernel/domain/item-details";
import { HTTP_SERVER } from "@/packages/external/di/packages.identifiers";
import { getTradeRecordResponseSchema } from "@/contexts/trade-records/external/validation/get-trade-record.response-schema";
import { listTradeRecordsResponseSchema } from "@/contexts/trade-records/external/validation/list-trade-records.response-schema";
import { fact } from "../../domain/trade-record/__builders__/trade-record-history.builder";
import { receivedRecord } from "../../domain/trade-record/__builders__/trade-record.builder";
import { saved } from "../../application/__builders__/saved-trade-record.builder";
import { recordPath, startTradeRecordsApi, TRADE_RECORDS_PATH } from "./__builders__/trade-records-api.builder";

const GET = "GET";
const ITEMS: [string, ItemDetails][] = [
    ["a described item", fullItemDetails()],
    ["an item nothing is known about", itemDetails()],
];

const savedWith = async (details: ItemDetails): Promise<string> => {
    const record = receivedRecord();
    record.describeItem(fact("described"), details);
    return (await saved(container, record)).getId().getValue();
};

const answerOf = async (path: string): Promise<unknown> => {
    const api = await startTradeRecordsApi(container);
    return JSON.parse((await api.send(GET, path)).body);
};

let container: Container;

describe("Trade record routes with the item's details", () => {
    beforeEach(() => {
        container = testContainer();
    });

    afterEach(async () => {
        await container.get(HTTP_SERVER).close();
    });

    it.each(ITEMS)("Should list %s as documented", async (_title, details) => {
        await savedWith(details);

        const page = await answerOf(TRADE_RECORDS_PATH);

        const { items } = listTradeRecordsResponseSchema.parse(page);
        expect(items).toEqual([expect.objectContaining(details)]);
    });

    it.each(ITEMS)("Should show %s as documented", async (_title, details) => {
        const id = await savedWith(details);

        const detail = await answerOf(recordPath(id));

        expect(getTradeRecordResponseSchema.parse(detail).record).toMatchObject(details);
    });
});
