import { ContainerModule, type ContainerModuleLoadOptions } from "inversify";
import {
    CLOCK,
    HTTP_CONTROLLER,
    HTTP_ERROR_MAPPING,
    HTTP_SERVER,
    QUERY_BUS,
} from "@/packages/external/di/packages.identifiers";
import { ValidatorZodAdapter } from "@/packages/external/validation/validator.zod-adapter";
import type { Clock } from "@/packages/application/clock";
import type { QueryBus } from "@/packages/application/query-bus";
import type { HttpServer } from "@/packages/infrastructure/http/http-server";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { AccountBalanceUnknownError } from "../../application/forecast-capital/account-balance-unknown.error";
import { TradesSummaryHttpController } from "../../infrastructure/controllers/trades-summary.http-controller";
import { ProfitOverTimeHttpController } from "../../infrastructure/controllers/profit-over-time.http-controller";
import { CapitalForecastHttpController } from "../../infrastructure/controllers/capital-forecast.http-controller";
import { tradesSummaryDoc } from "../../infrastructure/docs/trades-summary.route-doc";
import { profitOverTimeDoc } from "../../infrastructure/docs/profit-over-time.route-doc";
import { capitalForecastDoc } from "../../infrastructure/docs/capital-forecast.route-doc";
import { summarizeTradesSchema } from "../validation/summarize-trades.schema";
import { showProfitOverTimeSchema } from "../validation/show-profit-over-time.schema";
import { forecastCapitalSchema } from "../validation/forecast-capital.schema";
import { summarizeTradesResponseSchema } from "../validation/summarize-trades.response-schema";
import { profitOverTimeResponseSchema } from "../validation/show-profit-over-time.response-schema";
import { forecastCapitalResponseSchema } from "../validation/forecast-capital.response-schema";
import {
    CAPITAL_FORECAST_CONTROLLER,
    PROFIT_OVER_TIME_CONTROLLER,
    TRADES_SUMMARY_CONTROLLER,
} from "./trade-records-dashboard.identifiers";

export class TradeRecordsDashboardHttpModule extends ContainerModule {
    private static readonly HTTP_CONTROLLERS = [
        TRADES_SUMMARY_CONTROLLER,
        PROFIT_OVER_TIME_CONTROLLER,
        CAPITAL_FORECAST_CONTROLLER,
    ];
    private static readonly SUMMARY_DOC = tradesSummaryDoc(new ValidatorZodAdapter(summarizeTradesResponseSchema));
    private static readonly PROFIT_DOC = profitOverTimeDoc(new ValidatorZodAdapter(profitOverTimeResponseSchema));
    private static readonly FORECAST_DOC = capitalForecastDoc(new ValidatorZodAdapter(forecastCapitalResponseSchema));

    constructor() {
        super((options) => TradeRecordsDashboardHttpModule.bindAll(options));
    }

    private static bindAll(options: ContainerModuleLoadOptions): void {
        TradeRecordsDashboardHttpModule.bindControllers(options);
        TradeRecordsDashboardHttpModule.HTTP_CONTROLLERS.forEach((controller) =>
            options.bind(HTTP_CONTROLLER).toService(controller),
        );
        options
            .bind(HTTP_ERROR_MAPPING)
            .toConstantValue({ error: AccountBalanceUnknownError, status: HttpStatus.NOT_FOUND });
    }

    private static bindControllers({ bind }: ContainerModuleLoadOptions): void {
        const DOCS = TradeRecordsDashboardHttpModule;
        bind(TRADES_SUMMARY_CONTROLLER)
            .toResolvedValue(
                (http: HttpServer, bus: QueryBus, clock: Clock) =>
                    new TradesSummaryHttpController(
                        http,
                        bus,
                        new ValidatorZodAdapter(summarizeTradesSchema(clock)),
                        DOCS.SUMMARY_DOC,
                    ),
                [HTTP_SERVER, QUERY_BUS, CLOCK],
            )
            .inSingletonScope();
        bind(PROFIT_OVER_TIME_CONTROLLER)
            .toResolvedValue(
                (http: HttpServer, bus: QueryBus, clock: Clock) =>
                    new ProfitOverTimeHttpController(
                        http,
                        bus,
                        new ValidatorZodAdapter(showProfitOverTimeSchema(clock)),
                        DOCS.PROFIT_DOC,
                    ),
                [HTTP_SERVER, QUERY_BUS, CLOCK],
            )
            .inSingletonScope();
        bind(CAPITAL_FORECAST_CONTROLLER)
            .toResolvedValue(
                (http: HttpServer, bus: QueryBus, clock: Clock) =>
                    new CapitalForecastHttpController(
                        http,
                        bus,
                        new ValidatorZodAdapter(forecastCapitalSchema(clock)),
                        DOCS.FORECAST_DOC,
                    ),
                [HTTP_SERVER, QUERY_BUS, CLOCK],
            )
            .inSingletonScope();
    }
}
