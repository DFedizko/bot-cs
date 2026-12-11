import type { CommandBus } from "@/packages/application/command-bus";
import type { HttpController } from "@/packages/infrastructure/http/http-controller";
import type { HttpRequest, HttpResponse, HttpServer } from "@/packages/infrastructure/http/http-server";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { HttpRequestInput } from "@/packages/infrastructure/http/http-request-input";
import type { Validator } from "@/packages/infrastructure/validation/validator";
import type { HttpRouteDoc } from "@/packages/infrastructure/http/docs/http-route.doc";
import { WriteNotesCommand } from "../../application/write-notes/write-notes.command";

export type WriteTradeRecordNotesInput = {
    tradeRecordId: string;
    notes: string;
};

export class WriteTradeRecordNotesHttpController implements HttpController {
    static readonly PATH = "/trade-records/:tradeRecordId/notes";

    constructor(
        httpServer: HttpServer,
        private readonly commandBus: CommandBus,
        private readonly validator: Validator<WriteTradeRecordNotesInput>,
        doc: HttpRouteDoc,
    ) {
        httpServer.put(WriteTradeRecordNotesHttpController.PATH, (request) => this.handle(request), {
            input: validator,
            doc,
        });
    }

    async handle(request: HttpRequest): Promise<HttpResponse> {
        const input = this.validator.validate(HttpRequestInput.from(request));
        await this.commandBus.dispatch(new WriteNotesCommand(input));
        return { status: HttpStatus.OK };
    }
}
