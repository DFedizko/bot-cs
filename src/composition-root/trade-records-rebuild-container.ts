import { Container } from "inversify";
import { PackagesModule } from "@/packages/external/di/packages.module";
import { DatabaseModule } from "@/packages/external/database/database.module";
import { TradeRecordsModule } from "@/contexts/trade-records/external/di/trade-records.module";

export class TradeRecordsRebuildContainer extends Container {
    constructor(env: AppEnv) {
        super();
        this.load(new PackagesModule(env), new DatabaseModule(), new TradeRecordsModule());
    }
}
