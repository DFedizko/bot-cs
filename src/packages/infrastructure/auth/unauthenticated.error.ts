import { HttpError } from "../http/errors/http.error";
import { HttpStatus } from "../http/http-status";

export class UnauthenticatedError extends HttpError {
    constructor() {
        super({ message: "Sign in to use the bot", code: "UNAUTHENTICATED", status: HttpStatus.UNAUTHORIZED });
    }
}
