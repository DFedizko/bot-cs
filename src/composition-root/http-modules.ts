import type { ContainerModule } from "inversify";
import { ActivityHttpModule } from "@/contexts/activity/external/di/activity-http.module";
import { BiddingHttpModule } from "@/contexts/trading/bidding/external/di/bidding-http.module";
import { DepositHttpModule } from "@/contexts/trading/deposit/external/di/deposit-http.module";
import { TradeRecordsHttpModule } from "@/contexts/trade-records/external/di/trade-records-http.module";
import { TradeRecordsDashboardHttpModule } from "@/contexts/trade-records/external/di/trade-records-dashboard-http.module";
import { CatalogHttpModule } from "@/contexts/catalog/external/di/catalog-http.module";

export const HTTP_MODULES = (): ContainerModule[] => [
    new ActivityHttpModule(),
    new BiddingHttpModule(),
    new CatalogHttpModule(),
    new DepositHttpModule(),
    new TradeRecordsHttpModule(),
    new TradeRecordsDashboardHttpModule(),
];
