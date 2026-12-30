import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { itemInspection, notInspected } from "@/contexts/shared-kernel/domain/__builders__/item-inspection.builder";
import { HTTP_SERVER } from "@/packages/external/di/packages.identifiers";
import { getTradeRecordResponseSchema } from "@/contexts/trade-records/external/validation/get-trade-record.response-schema";
import { listTradeRecordsResponseSchema } from "@/contexts/trade-records/external/validation/list-trade-records.response-schema";
import type { TradeRecord } from "@/contexts/trade-records/domain/trade-record/trade-record";
import { fact, WEAR_FLOAT } from "../../domain/trade-record/__builders__/trade-record-history.builder";
import { receivedRecord } from "../../domain/trade-record/__builders__/trade-record.builder";
import { saved } from "../../application/__builders__/saved-trade-record.builder";
import { recordPath, startTradeRecordsApi, TRADE_RECORDS_PATH } from "./__builders__/trade-records-api.builder";

const GET = "GET";

const inspectedRecord = (): TradeRecord => {
    const record = receivedRecord();
    record.inspectItem(fact("inspected"), itemInspection());
    return record;
};
const ITEMS = [
    { item: "an inspected item", build: inspectedRecord, shown: itemInspection() },
    { item: "an item never inspected", build: () => receivedRecord(), shown: notInspected() },
];

const answerOf = async (path: string): Promise<unknown> => {
    const api = await startTradeRecordsApi(container);
    return JSON.parse((await api.send(GET, path)).body);
};

let container: Container;

describe("Trade record routes with the item's inspection", () => {
    beforeEach(() => {
        container = testContainer();
    });

    afterEach(async () => {
        await container.get(HTTP_SERVER).close();
    });

    it.each(ITEMS)("Should list $item next to its rounded float", async ({ build, shown }) => {
        await saved(container, build());

        const page = await answerOf(TRADE_RECORDS_PATH);

        const { items } = listTradeRecordsResponseSchema.parse(page);
        expect(items).toEqual([expect.objectContaining({ wearFloat: WEAR_FLOAT, ...shown })]);
    });

    it.each(ITEMS)("Should show $item next to its rounded float", async ({ build, shown }) => {
        const record = await saved(container, build());

        const detail = await answerOf(recordPath(record.getId().getValue()));

        expect(getTradeRecordResponseSchema.parse(detail).record).toMatchObject({ wearFloat: WEAR_FLOAT, ...shown });
    });
});
