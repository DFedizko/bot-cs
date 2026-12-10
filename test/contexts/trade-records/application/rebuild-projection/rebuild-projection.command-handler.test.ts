import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { COMMAND_BUS } from "@/packages/external/di/packages.identifiers";
import { TRADE_RECORDS_PROJECTION_DAO } from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { RebuildProjectionCommand } from "@/contexts/trade-records/application/rebuild-projection/rebuild-projection.command";
import { listedRecord, receivedRecord } from "../../domain/trade-record/__builders__/trade-record.builder";
import { projectionOf, saved } from "../__builders__/saved-trade-record.builder";

const OTHER_PURCHASE_ID = 391827365;

let container: Container;

describe("RebuildProjectionCommandHandler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should rebuild a lost projection equal to the one written live", async () => {
        await saved(container, listedRecord());
        await saved(container, receivedRecord({ purchaseId: OTHER_PURCHASE_ID }));
        const live = await projectionOf(container);
        await container.get(TRADE_RECORDS_PROJECTION_DAO).replaceAll([]);

        await container.get(COMMAND_BUS).dispatch(new RebuildProjectionCommand());

        expect(await projectionOf(container)).toEqual(live);
    });
});
