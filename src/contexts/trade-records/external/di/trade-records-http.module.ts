import { ContainerModule, type ContainerModuleLoadOptions } from "inversify";
import {
    COMMAND_BUS,
    HTTP_CONTROLLER,
    HTTP_ERROR_MAPPING,
    HTTP_SERVER,
    QUERY_BUS,
} from "@/packages/external/di/packages.identifiers";
import { ValidatorZodAdapter } from "@/packages/external/validation/validator.zod-adapter";
import type { CommandBus } from "@/packages/application/command-bus";
import type { QueryBus } from "@/packages/application/query-bus";
import type { HttpServer } from "@/packages/infrastructure/http/http-server";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { RetryOnConflictCommandBus } from "@/packages/infrastructure/command-bus/command-bus.retry-on-conflict";
import { ConcurrencyConflictError } from "@/packages/error/concurrency-conflict.error";
import { CONFLICT_RETRIES } from "./trade-records.constants";
import { TradeRecordNotFoundError } from "../../application/trade-record-not-found.error";
import { ListTradeRecordsHttpController } from "../../infrastructure/controllers/list-trade-records.http-controller";
import { GetTradeRecordHttpController } from "../../infrastructure/controllers/get-trade-record.http-controller";
import { SetTradeRecordCostHttpController } from "../../infrastructure/controllers/set-trade-record-cost.http-controller";
import { WriteTradeRecordNotesHttpController } from "../../infrastructure/controllers/write-trade-record-notes.http-controller";
import { listTradeRecordsDoc } from "../../infrastructure/docs/list-trade-records.route-doc";
import { getTradeRecordDoc } from "../../infrastructure/docs/get-trade-record.route-doc";
import { setTradeRecordCostDoc } from "../../infrastructure/docs/set-trade-record-cost.route-doc";
import { writeTradeRecordNotesDoc } from "../../infrastructure/docs/write-trade-record-notes.route-doc";
import { listTradeRecordsSchema } from "../validation/list-trade-records.schema";
import { listTradeRecordsResponseSchema } from "../validation/list-trade-records.response-schema";
import { getTradeRecordSchema } from "../validation/get-trade-record.schema";
import { getTradeRecordResponseSchema } from "../validation/get-trade-record.response-schema";
import { setTradeRecordCostSchema } from "../validation/set-trade-record-cost.schema";
import { writeTradeRecordNotesSchema } from "../validation/write-trade-record-notes.schema";
import {
    GET_TRADE_RECORD_CONTROLLER,
    LIST_TRADE_RECORDS_CONTROLLER,
    SET_TRADE_RECORD_COST_CONTROLLER,
    WRITE_TRADE_RECORD_NOTES_CONTROLLER,
} from "./trade-records.identifiers";

export class TradeRecordsHttpModule extends ContainerModule {
    private static readonly HTTP_CONTROLLERS = [
        LIST_TRADE_RECORDS_CONTROLLER,
        GET_TRADE_RECORD_CONTROLLER,
        SET_TRADE_RECORD_COST_CONTROLLER,
        WRITE_TRADE_RECORD_NOTES_CONTROLLER,
    ];
    private static readonly LIST_DOC = listTradeRecordsDoc(new ValidatorZodAdapter(listTradeRecordsResponseSchema));
    private static readonly GET_DOC = getTradeRecordDoc(new ValidatorZodAdapter(getTradeRecordResponseSchema));

    constructor() {
        super((options) => TradeRecordsHttpModule.bindAll(options));
    }

    private static bindAll(options: ContainerModuleLoadOptions): void {
        TradeRecordsHttpModule.bindQueryRoutes(options);
        TradeRecordsHttpModule.bindCommandRoutes(options);
        TradeRecordsHttpModule.HTTP_CONTROLLERS.forEach((controller) =>
            options.bind(HTTP_CONTROLLER).toService(controller),
        );
        options
            .bind(HTTP_ERROR_MAPPING)
            .toConstantValue({ error: TradeRecordNotFoundError, status: HttpStatus.NOT_FOUND });
        options
            .bind(HTTP_ERROR_MAPPING)
            .toConstantValue({ error: ConcurrencyConflictError, status: HttpStatus.CONFLICT });
    }

    private static bindQueryRoutes({ bind }: ContainerModuleLoadOptions): void {
        const listValidator = new ValidatorZodAdapter(listTradeRecordsSchema);
        const getValidator = new ValidatorZodAdapter(getTradeRecordSchema);
        bind(LIST_TRADE_RECORDS_CONTROLLER)
            .toResolvedValue(
                (http: HttpServer, bus: QueryBus) =>
                    new ListTradeRecordsHttpController(http, bus, listValidator, TradeRecordsHttpModule.LIST_DOC),
                [HTTP_SERVER, QUERY_BUS],
            )
            .inSingletonScope();
        bind(GET_TRADE_RECORD_CONTROLLER)
            .toResolvedValue(
                (http: HttpServer, bus: QueryBus) =>
                    new GetTradeRecordHttpController(http, bus, getValidator, TradeRecordsHttpModule.GET_DOC),
                [HTTP_SERVER, QUERY_BUS],
            )
            .inSingletonScope();
    }

    private static bindCommandRoutes({ bind }: ContainerModuleLoadOptions): void {
        const costValidator = new ValidatorZodAdapter(setTradeRecordCostSchema);
        const notesValidator = new ValidatorZodAdapter(writeTradeRecordNotesSchema);
        bind(SET_TRADE_RECORD_COST_CONTROLLER)
            .toResolvedValue(
                (http: HttpServer, bus: CommandBus) =>
                    new SetTradeRecordCostHttpController(
                        http,
                        TradeRecordsHttpModule.retryingConflicts(bus),
                        costValidator,
                        setTradeRecordCostDoc,
                    ),
                [HTTP_SERVER, COMMAND_BUS],
            )
            .inSingletonScope();
        bind(WRITE_TRADE_RECORD_NOTES_CONTROLLER)
            .toResolvedValue(
                (http: HttpServer, bus: CommandBus) =>
                    new WriteTradeRecordNotesHttpController(
                        http,
                        TradeRecordsHttpModule.retryingConflicts(bus),
                        notesValidator,
                        writeTradeRecordNotesDoc,
                    ),
                [HTTP_SERVER, COMMAND_BUS],
            )
            .inSingletonScope();
    }

    private static retryingConflicts(bus: CommandBus): CommandBus {
        return new RetryOnConflictCommandBus(bus, CONFLICT_RETRIES);
    }
}
