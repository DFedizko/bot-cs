import type { Container } from "inversify";
import { Bootstrap } from "@/composition-root/bootstrap";
import { testContainer } from "@/__builders__/test-container.builder";
import { HTTP_SERVER } from "@/packages/external/di/packages.identifiers";
import * as catalog from "@/contexts/catalog/external/di/catalog.identifiers";
import * as delivery from "@/contexts/delivery/external/di/delivery.identifiers";
import * as tradeRecords from "@/contexts/trade-records/external/di/trade-records.identifiers";
import * as bidding from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import * as deposit from "@/contexts/trading/deposit/external/di/deposit.identifiers";
import * as tradingShared from "@/contexts/trading/shared/external/di/trading-shared.identifiers";
import * as database from "@/packages/external/database/database.identifiers";
import * as packages from "@/packages/external/di/packages.identifiers";

const ENVIRONMENTS: AppEnv["NODE_ENV"][] = ["production", "development"];
const SELF_STARTING = /(WsController|StartupController|Startup|LoadingController)$/;
const IDENTIFIER_MODULES = [catalog, delivery, tradeRecords, bidding, deposit, tradingShared, database, packages];
const EXPECTED_CONTROLLERS = [
    "AuctionUpdateWsController",
    "DeletedItemWsController",
    "AccountSyncStartup",
    "ParticipationsStartup",
    "NewItemWsController",
    "InitCsgSessionWsController",
    "MarketConnectionWsController",
    "TradeStatusWsController",
    "SaleTradeStatusWsController",
    "DepositsWsController",
    "RawCsgEventsCaptureWsController",
    "ActiveWithdrawalsStartupController",
    "SaleOffersStartupController",
    "TradeTrackingStartupController",
    "DepositsStartupController",
    "TradeReconciliationStartup",
    "CatalogLoadingController",
    "DatabaseStartup",
];

const selfStartingIds = (): symbol[] =>
    IDENTIFIER_MODULES.flatMap((module) => Object.values(module))
        .filter((value): value is symbol => typeof value === "symbol")
        .filter((id) => SELF_STARTING.test(id.description ?? ""));

const describeIds = (ids: symbol[]): string[] => ids.map((id) => id.description ?? "").sort();

const notStartedBy = async (bootContainer: Container): Promise<string[]> => {
    const getAsyncSpy = jest.spyOn(bootContainer, "getAsync");
    await new Bootstrap(bootContainer).run();
    const requested = new Set(getAsyncSpy.mock.calls.map(([id]) => id));
    const bound = selfStartingIds().filter((id) => bootContainer.isBound(id));
    return describeIds(bound.filter((id) => !requested.has(id)));
};

let container: Container;

describe("Bootstrap controllers", () => {
    afterEach(async () => {
        await container.get(HTTP_SERVER).close();
    });

    it("Should know every controller that starts itself once resolved", () => {
        container = testContainer();

        const found = describeIds(selfStartingIds());

        expect(found).toEqual([...EXPECTED_CONTROLLERS].sort());
    });

    it.each(ENVIRONMENTS)("Should start every bound self-starting controller in %s", async (environment) => {
        container = testContainer(environment);

        const missing = await notStartedBy(container);

        expect(missing).toEqual([]);
    });
});
