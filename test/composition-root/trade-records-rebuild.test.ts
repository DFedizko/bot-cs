import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { TradeRecordsRebuild } from "@/composition-root/trade-records-rebuild";
import { TRADE_RECORDS_PROJECTION_DAO } from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { listedRecord } from "../contexts/trade-records/domain/trade-record/__builders__/trade-record.builder";
import { projectionOf, saved } from "../contexts/trade-records/application/__builders__/saved-trade-record.builder";

let container: Container;

describe("TradeRecordsRebuild", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should rebuild the projection and tell how many trade records it holds", async () => {
        await saved(container, listedRecord());
        const live = await projectionOf(container);
        await container.get(TRADE_RECORDS_PROJECTION_DAO).replaceAll([]);

        const rebuilt = await new TradeRecordsRebuild(container).run();

        expect({ rebuilt, rows: await projectionOf(container) }).toEqual({ rebuilt: 1, rows: live });
    });
});
