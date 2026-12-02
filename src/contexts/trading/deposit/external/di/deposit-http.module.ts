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
import { UnknownAccountError } from "../../application/unknown-account.error";
import { CsgRefusedError } from "../../application/csg-refused.error";
import { CsgUnavailableError } from "../../application/csg-unavailable.error";
import { ListInventoryHttpController } from "../../infrastructure/controllers/list-inventory.http-controller";
import { ListDepositsHttpController } from "../../infrastructure/controllers/list-deposits.http-controller";
import { DepositItemsHttpController } from "../../infrastructure/controllers/deposit-items.http-controller";
import { UpdateDepositPriceHttpController } from "../../infrastructure/controllers/update-deposit-price.http-controller";
import { CancelDepositHttpController } from "../../infrastructure/controllers/cancel-deposit.http-controller";
import { SellDepositNowHttpController } from "../../infrastructure/controllers/sell-deposit-now.http-controller";
import { listInventoryDoc } from "../../infrastructure/docs/list-inventory.route-doc";
import { listDepositsDoc } from "../../infrastructure/docs/list-deposits.route-doc";
import { depositItemsDoc } from "../../infrastructure/docs/deposit-items.route-doc";
import { updateDepositPriceDoc } from "../../infrastructure/docs/update-deposit-price.route-doc";
import { cancelDepositDoc } from "../../infrastructure/docs/cancel-deposit.route-doc";
import { sellDepositNowDoc } from "../../infrastructure/docs/sell-deposit-now.route-doc";
import {
    depositActionSchema,
    depositItemsSchema,
    listDepositsSchema,
    listInventorySchema,
    updateDepositPriceSchema,
} from "../validation/deposit-routes.schema";
import { listInventoryResponseSchema } from "../validation/list-inventory.response-schema";
import { listDepositsResponseSchema } from "../validation/list-deposits.response-schema";
import {
    CANCEL_DEPOSIT_CONTROLLER,
    DEPOSIT_ITEMS_CONTROLLER,
    LIST_DEPOSITS_CONTROLLER,
    LIST_INVENTORY_CONTROLLER,
    SELL_DEPOSIT_NOW_CONTROLLER,
    UPDATE_DEPOSIT_PRICE_CONTROLLER,
} from "./deposit.identifiers";

export class DepositHttpModule extends ContainerModule {
    private static readonly HTTP_CONTROLLERS = [
        LIST_INVENTORY_CONTROLLER,
        LIST_DEPOSITS_CONTROLLER,
        DEPOSIT_ITEMS_CONTROLLER,
        UPDATE_DEPOSIT_PRICE_CONTROLLER,
        CANCEL_DEPOSIT_CONTROLLER,
        SELL_DEPOSIT_NOW_CONTROLLER,
    ];
    private static readonly ACTION_VALIDATOR = new ValidatorZodAdapter(depositActionSchema);

    constructor() {
        super((options) => DepositHttpModule.bindAll(options));
    }

    private static bindAll(options: ContainerModuleLoadOptions): void {
        DepositHttpModule.bindQueryRoutes(options);
        DepositHttpModule.bindCommandRoutes(options);
        DepositHttpModule.HTTP_CONTROLLERS.forEach((controller) => options.bind(HTTP_CONTROLLER).toService(controller));
        DepositHttpModule.bindErrorMappings(options);
    }

    private static bindQueryRoutes({ bind }: ContainerModuleLoadOptions): void {
        const inventoryDoc = listInventoryDoc(new ValidatorZodAdapter(listInventoryResponseSchema));
        const depositsDoc = listDepositsDoc(new ValidatorZodAdapter(listDepositsResponseSchema));
        bind(LIST_INVENTORY_CONTROLLER)
            .toResolvedValue(
                (http: HttpServer, bus: QueryBus) =>
                    new ListInventoryHttpController(
                        http,
                        bus,
                        new ValidatorZodAdapter(listInventorySchema),
                        inventoryDoc,
                    ),
                [HTTP_SERVER, QUERY_BUS],
            )
            .inSingletonScope();
        bind(LIST_DEPOSITS_CONTROLLER)
            .toResolvedValue(
                (http: HttpServer, bus: QueryBus) =>
                    new ListDepositsHttpController(http, bus, new ValidatorZodAdapter(listDepositsSchema), depositsDoc),
                [HTTP_SERVER, QUERY_BUS],
            )
            .inSingletonScope();
    }

    private static bindCommandRoutes({ bind }: ContainerModuleLoadOptions): void {
        const action = DepositHttpModule.ACTION_VALIDATOR;
        bind(DEPOSIT_ITEMS_CONTROLLER)
            .toResolvedValue(
                (http: HttpServer, bus: CommandBus) =>
                    new DepositItemsHttpController(
                        http,
                        bus,
                        new ValidatorZodAdapter(depositItemsSchema),
                        depositItemsDoc,
                    ),
                [HTTP_SERVER, COMMAND_BUS],
            )
            .inSingletonScope();
        bind(UPDATE_DEPOSIT_PRICE_CONTROLLER)
            .toResolvedValue(
                (http: HttpServer, bus: CommandBus) =>
                    new UpdateDepositPriceHttpController(
                        http,
                        bus,
                        new ValidatorZodAdapter(updateDepositPriceSchema),
                        updateDepositPriceDoc,
                    ),
                [HTTP_SERVER, COMMAND_BUS],
            )
            .inSingletonScope();
        bind(CANCEL_DEPOSIT_CONTROLLER)
            .toResolvedValue(
                (http: HttpServer, bus: CommandBus) =>
                    new CancelDepositHttpController(http, bus, action, cancelDepositDoc),
                [HTTP_SERVER, COMMAND_BUS],
            )
            .inSingletonScope();
        bind(SELL_DEPOSIT_NOW_CONTROLLER)
            .toResolvedValue(
                (http: HttpServer, bus: CommandBus) =>
                    new SellDepositNowHttpController(http, bus, action, sellDepositNowDoc),
                [HTTP_SERVER, COMMAND_BUS],
            )
            .inSingletonScope();
    }

    private static bindErrorMappings({ bind }: ContainerModuleLoadOptions): void {
        bind(HTTP_ERROR_MAPPING).toConstantValue({ error: UnknownAccountError, status: HttpStatus.NOT_FOUND });
        bind(HTTP_ERROR_MAPPING).toConstantValue({ error: CsgRefusedError, status: HttpStatus.UNPROCESSABLE_ENTITY });
        bind(HTTP_ERROR_MAPPING).toConstantValue({
            error: CsgUnavailableError,
            status: HttpStatus.SERVICE_UNAVAILABLE,
        });
    }
}
