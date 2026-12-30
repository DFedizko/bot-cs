import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { itemInspection } from "@/contexts/shared-kernel/domain/__builders__/item-inspection.builder";
import { HTTP_SERVER } from "@/packages/external/di/packages.identifiers";
import { getTradeRecordResponseSchema } from "@/contexts/trade-records/external/validation/get-trade-record.response-schema";
import { listTradeRecordsResponseSchema } from "@/contexts/trade-records/external/validation/list-trade-records.response-schema";
import type { TradeRecord } from "@/contexts/trade-records/domain/trade-record/trade-record";
import { fact } from "../../domain/trade-record/__builders__/trade-record-history.builder";
import { receivedRecord } from "../../domain/trade-record/__builders__/trade-record.builder";
import { saved } from "../../application/__builders__/saved-trade-record.builder";
import { recordPath, startTradeRecordsApi, TRADE_RECORDS_PATH } from "./__builders__/trade-records-api.builder";

const GET = "GET";
const MARBLE_FADE = "★ StatTrak™ Karambit | Marble Fade (Factory New)";
const BLACKBOOK = "★ Specialist Gloves | Blackbook (Field-Tested)";
const REDLINE = "AK-47 | Redline (Field-Tested)";

const inspected = (marketHashName: string, patternNumber: number | null): TradeRecord => {
    const record = receivedRecord({ marketHashName });
    record.inspectItem(fact("inspected"), itemInspection({ patternNumber }));
    return record;
};
const ITEMS = [
    { item: "a rare pattern", record: () => inspected(MARBLE_FADE, 16), names: ["Fire & Ice 2nd Max"] },
    {
        item: "two rare patterns, the best first",
        record: () => inspected(BLACKBOOK, 44),
        names: ["Ski Mask + D Combos", "Right Hand D"],
    },
    { item: "the seed of a rare pattern on another skin", record: () => inspected(REDLINE, 16), names: [] },
    { item: "no known pattern number", record: () => inspected(MARBLE_FADE, null), names: [] },
];

const answerOf = async (path: string): Promise<unknown> => {
    const api = await startTradeRecordsApi(container);
    return JSON.parse((await api.send(GET, path)).body);
};

let container: Container;

describe("Trade record routes with the item's rare patterns", () => {
    beforeEach(() => {
        container = testContainer();
    });

    afterEach(async () => {
        await container.get(HTTP_SERVER).close();
    });

    it.each(ITEMS)("Should list an item with $item", async ({ record, names }) => {
        await saved(container, record());

        const page = await answerOf(TRADE_RECORDS_PATH);

        expect(listTradeRecordsResponseSchema.parse(page).items).toEqual([
            expect.objectContaining({ rarePatterns: names }),
        ]);
    });

    it.each(ITEMS)("Should show an item with $item", async ({ record, names }) => {
        const kept = await saved(container, record());

        const detail = await answerOf(recordPath(kept.getId().getValue()));

        expect(getTradeRecordResponseSchema.parse(detail).record).toMatchObject({ rarePatterns: names });
    });
});
