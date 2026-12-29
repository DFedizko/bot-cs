import type { CommandBus } from "@/packages/application/command-bus";
import type { QueryBus } from "@/packages/application/query-bus";
import type { HttpRouteDoc } from "@/packages/infrastructure/http/docs/http-route.doc";
import type { EventStream } from "@/packages/infrastructure/http/event-stream";
import type { HttpController } from "@/packages/infrastructure/http/http-controller";
import { HttpRequestInput } from "@/packages/infrastructure/http/http-request-input";
import type { HttpRequest, HttpResponse, HttpServer } from "@/packages/infrastructure/http/http-server";
import type { Validator } from "@/packages/infrastructure/validation/validator";
import { RecallTradesCommand } from "../../application/recall-trades/recall-trades.command";
import { WatchActivityQuery, type WatchActivityProps } from "../../application/watch-activity/watch-activity.query";
import { ActivityMessages } from "./activity-messages";

export type WatchActivityInput = Omit<WatchActivityProps, "lastId">;

export class WatchActivityHttpController implements HttpController {
    static readonly PATH = "/accounts/:accountId/activity";

    constructor(
        httpServer: HttpServer,
        private readonly commandBus: CommandBus,
        private readonly queryBus: QueryBus,
        private readonly validator: Validator<WatchActivityInput>,
        private readonly eventStream: EventStream,
        doc: HttpRouteDoc,
    ) {
        httpServer.get(WatchActivityHttpController.PATH, (request) => this.handle(request), { input: validator, doc });
    }

    async handle(request: HttpRequest): Promise<HttpResponse> {
        const input = this.validator.validate(HttpRequestInput.fromQuery(request));
        const lastId = this.eventStream.lastIdOf(request);
        await this.commandBus.dispatch(new RecallTradesCommand(input.accountId));
        const activity = await this.queryBus.ask(new WatchActivityQuery({ ...input, lastId }));
        return this.eventStream.open(new ActivityMessages(activity));
    }
}
