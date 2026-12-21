import type { QueryBus } from "@/packages/application/query-bus";
import type { HttpController } from "@/packages/infrastructure/http/http-controller";
import type { HttpRequest, HttpResponse, HttpServer } from "@/packages/infrastructure/http/http-server";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { HttpRequestInput } from "@/packages/infrastructure/http/http-request-input";
import type { Validator } from "@/packages/infrastructure/validation/validator";
import type { HttpRouteDoc } from "@/packages/infrastructure/http/docs/http-route.doc";
import {
    ForecastCapitalQuery,
    type ForecastCapitalOptions,
} from "../../application/forecast-capital/forecast-capital.query";

export type CapitalForecastInput = ForecastCapitalOptions;

export class CapitalForecastHttpController implements HttpController {
    static readonly PATH = "/accounts/:accountId/trade-records/capital-forecast";

    constructor(
        httpServer: HttpServer,
        private readonly queryBus: QueryBus,
        private readonly validator: Validator<CapitalForecastInput>,
        doc: HttpRouteDoc,
    ) {
        httpServer.get(CapitalForecastHttpController.PATH, (request) => this.handle(request), {
            input: validator,
            doc,
        });
    }

    async handle(request: HttpRequest): Promise<HttpResponse> {
        const input = this.validator.validate(HttpRequestInput.fromQuery(request));
        const body = await this.queryBus.ask(new ForecastCapitalQuery(input));
        return { status: HttpStatus.OK, body };
    }
}
