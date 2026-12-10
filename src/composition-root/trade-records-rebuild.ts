import type { Container } from "inversify";
import { COMMAND_BUS } from "@/packages/external/di/packages.identifiers";
import { DATABASE_STARTUP } from "@/packages/external/database/database.identifiers";
import { TRADE_RECORDS_PROJECTION_DAO } from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { RebuildProjectionCommand } from "@/contexts/trade-records/application/rebuild-projection/rebuild-projection.command";

export class TradeRecordsRebuild {
    constructor(private readonly container: Container) {}

    async run(): Promise<number> {
        await (await this.container.getAsync(DATABASE_STARTUP)).prepare();
        await (await this.container.getAsync(COMMAND_BUS)).dispatch(new RebuildProjectionCommand());
        return (await (await this.container.getAsync(TRADE_RECORDS_PROJECTION_DAO)).readAll()).length;
    }
}
