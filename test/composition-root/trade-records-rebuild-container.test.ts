import { AUTH_ENV } from "@/__builders__/auth-env.builder";
import { silentLogs } from "@/__builders__/silent-logs.builder";
import type { Container } from "inversify";
import { TradeRecordsRebuildContainer } from "@/composition-root/trade-records-rebuild-container";
import { TradeRecordsRebuild } from "@/composition-root/trade-records-rebuild";
import { DATABASE_MIGRATOR } from "@/packages/external/database/database.identifiers";
import { CSG_WS_CLIENT, SOCKET_METADATA } from "@/contexts/trading/shared/external/di/trading-shared.identifiers";
import { TRADE_RECORDS_PROJECTION_DAO } from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { listedRecord } from "../contexts/trade-records/domain/trade-record/__builders__/trade-record.builder";
import { projectionOf, saved } from "../contexts/trade-records/application/__builders__/saved-trade-record.builder";

const PRODUCTION_ENV: AppEnv = {
    NODE_ENV: "production",
    CSGOEMPIRE_API_KEY: "api-key",
    HTTP_PORT: 0,
    DATABASE_PATH: ":memory:",
    ...AUTH_ENV,
};
const MARKETPLACE_CONNECTIONS = [SOCKET_METADATA, CSG_WS_CLIENT];

let container: Container;

describe("TradeRecordsRebuildContainer", () => {
    beforeEach(() => {
        container = silentLogs(new TradeRecordsRebuildContainer(PRODUCTION_ENV));
        container.get(DATABASE_MIGRATOR).migrate();
    });

    it("Should rebuild the projection from the events alone", async () => {
        await saved(container, listedRecord());
        const live = await projectionOf(container);
        await container.get(TRADE_RECORDS_PROJECTION_DAO).replaceAll([]);

        await new TradeRecordsRebuild(container).run();

        expect(await projectionOf(container)).toEqual(live);
    });

    it("Should open no connection to the marketplace", () => {
        const bound = MARKETPLACE_CONNECTIONS.filter((connection) => container.isBound(connection));

        expect(bound).toEqual([]);
    });
});
