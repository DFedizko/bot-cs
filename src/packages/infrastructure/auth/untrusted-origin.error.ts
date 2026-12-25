import { HttpError } from "../http/errors/http.error";
import { HttpStatus } from "../http/http-status";

export class UntrustedOriginError extends HttpError {
    constructor() {
        super({
            message: "Only the app itself may send this request",
            code: "UNTRUSTED_ORIGIN",
            status: HttpStatus.FORBIDDEN,
        });
    }
}
