import { ContainerModule, type ContainerModuleLoadOptions } from "inversify";
import {
    COMMAND_BUS,
    EVENT_STREAM,
    HTTP_CONTROLLER,
    HTTP_SERVER,
    QUERY_BUS,
} from "@/packages/external/di/packages.identifiers";
import { ValidatorZodAdapter } from "@/packages/external/validation/validator.zod-adapter";
import type { CommandBus } from "@/packages/application/command-bus";
import type { QueryBus } from "@/packages/application/query-bus";
import type { EventStream } from "@/packages/infrastructure/http/event-stream";
import type { HttpServer } from "@/packages/infrastructure/http/http-server";
import { WatchActivityHttpController } from "../../infrastructure/controllers/watch-activity.http-controller";
import { watchActivityDoc } from "../../infrastructure/docs/watch-activity.route-doc";
import { activityMessageSchema } from "../validation/watch-activity.response-schema";
import { watchActivitySchema } from "../validation/watch-activity.schema";
import { WATCH_ACTIVITY_CONTROLLER } from "./activity.identifiers";

export class ActivityHttpModule extends ContainerModule {
    private static readonly DOC = watchActivityDoc(new ValidatorZodAdapter(activityMessageSchema));

    constructor() {
        super((options) => ActivityHttpModule.bindAll(options));
    }

    private static bindAll({ bind }: ContainerModuleLoadOptions): void {
        bind(WATCH_ACTIVITY_CONTROLLER)
            .toResolvedValue(
                (http: HttpServer, commandBus: CommandBus, queryBus: QueryBus, stream: EventStream) =>
                    new WatchActivityHttpController(
                        http,
                        commandBus,
                        queryBus,
                        new ValidatorZodAdapter(watchActivitySchema),
                        stream,
                        ActivityHttpModule.DOC,
                    ),
                [HTTP_SERVER, COMMAND_BUS, QUERY_BUS, EVENT_STREAM],
            )
            .inSingletonScope();
        bind(HTTP_CONTROLLER).toService(WATCH_ACTIVITY_CONTROLLER);
    }
}
