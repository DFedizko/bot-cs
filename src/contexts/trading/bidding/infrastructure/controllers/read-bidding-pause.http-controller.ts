import type { QueryBus } from "@/packages/application/query-bus";
import type { HttpRouteDoc } from "@/packages/infrastructure/http/docs/http-route.doc";
import type { HttpController } from "@/packages/infrastructure/http/http-controller";
import { HttpRequestInput } from "@/packages/infrastructure/http/http-request-input";
import type { HttpRequest, HttpResponse, HttpServer } from "@/packages/infrastructure/http/http-server";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import type { Validator } from "@/packages/infrastructure/validation/validator";
import { ReadBiddingPauseQuery } from "../../application/read-bidding-pause/read-bidding-pause.query";

export type ReadBiddingPauseInput = {
    accountId: number;
};

export class ReadBiddingPauseHttpController implements HttpController {
    static readonly PATH = "/accounts/:accountId/bidding";

    constructor(
        httpServer: HttpServer,
        private readonly queryBus: QueryBus,
        private readonly validator: Validator<ReadBiddingPauseInput>,
        doc: HttpRouteDoc,
    ) {
        httpServer.get(ReadBiddingPauseHttpController.PATH, (request) => this.handle(request), {
            input: validator,
            doc,
        });
    }

    async handle(request: HttpRequest): Promise<HttpResponse> {
        const { accountId } = this.validator.validate(HttpRequestInput.fromQuery(request));
        const body = await this.queryBus.ask(new ReadBiddingPauseQuery(accountId));
        return { status: HttpStatus.OK, body };
    }
}
