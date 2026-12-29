import { HttpStatus } from "../http-status";
import { HttpError } from "./http.error";

export class TooManyStreamsError extends HttpError {
    constructor() {
        super({
            message: "Too many pages are open; close one and try again",
            code: "TOO_MANY_STREAMS",
            status: HttpStatus.SERVICE_UNAVAILABLE,
        });
    }
}
