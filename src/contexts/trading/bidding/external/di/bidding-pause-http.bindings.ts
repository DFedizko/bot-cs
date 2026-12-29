import type { ContainerModuleLoadOptions } from "inversify";
import type { CommandBus } from "@/packages/application/command-bus";
import type { QueryBus } from "@/packages/application/query-bus";
import {
    COMMAND_BUS,
    HTTP_CONTROLLER,
    HTTP_ERROR_MAPPING,
    HTTP_SERVER,
    QUERY_BUS,
} from "@/packages/external/di/packages.identifiers";
import { ValidatorZodAdapter } from "@/packages/external/validation/validator.zod-adapter";
import type { HttpServer } from "@/packages/infrastructure/http/http-server";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { AccountNotFoundError } from "../../domain/account/errors/account-not-found.error";
import { ReadBiddingPauseHttpController } from "../../infrastructure/controllers/read-bidding-pause.http-controller";
import { ToggleBiddingHttpController } from "../../infrastructure/controllers/toggle-bidding.http-controller";
import { readBiddingPauseDoc } from "../../infrastructure/docs/read-bidding-pause.route-doc";
import { toggleBiddingDoc } from "../../infrastructure/docs/toggle-bidding.route-doc";
import { readBiddingPauseResponseSchema } from "../validation/read-bidding-pause.response-schema";
import { readBiddingPauseSchema } from "../validation/read-bidding-pause.schema";
import { toggleBiddingSchema } from "../validation/toggle-bidding.schema";
import { READ_BIDDING_PAUSE_CONTROLLER, TOGGLE_BIDDING_CONTROLLER } from "./bidding.identifiers";

const READ_BIDDING_PAUSE_DOC = readBiddingPauseDoc(new ValidatorZodAdapter(readBiddingPauseResponseSchema));

export const bindBiddingPauseRoutes = ({ bind }: ContainerModuleLoadOptions): void => {
    bind(TOGGLE_BIDDING_CONTROLLER)
        .toResolvedValue(
            (http: HttpServer, bus: CommandBus) =>
                new ToggleBiddingHttpController(
                    http,
                    bus,
                    new ValidatorZodAdapter(toggleBiddingSchema),
                    toggleBiddingDoc,
                ),
            [HTTP_SERVER, COMMAND_BUS],
        )
        .inSingletonScope();
    bind(READ_BIDDING_PAUSE_CONTROLLER)
        .toResolvedValue(
            (http: HttpServer, bus: QueryBus) =>
                new ReadBiddingPauseHttpController(
                    http,
                    bus,
                    new ValidatorZodAdapter(readBiddingPauseSchema),
                    READ_BIDDING_PAUSE_DOC,
                ),
            [HTTP_SERVER, QUERY_BUS],
        )
        .inSingletonScope();
    bind(HTTP_CONTROLLER).toService(TOGGLE_BIDDING_CONTROLLER);
    bind(HTTP_CONTROLLER).toService(READ_BIDDING_PAUSE_CONTROLLER);
    bind(HTTP_ERROR_MAPPING).toConstantValue({ error: AccountNotFoundError, status: HttpStatus.NOT_FOUND });
};
