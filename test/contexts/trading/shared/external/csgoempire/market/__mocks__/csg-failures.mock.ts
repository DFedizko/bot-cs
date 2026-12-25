import { HttpError } from "@/packages/infrastructure/http/errors/http.error";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { documentedRateLimit, itemUnavailable, lockTimeout, undocumentedRefusal } from "./csg-refusals.mock";

const CLIENT_ERROR_CODE = "ERR_BAD_REQUEST";
const SERVER_ERROR_CODE = "ERR_BAD_RESPONSE";
const HOST_NOT_FOUND = "ENOTFOUND";
const CONNECTION_RESET = "ECONNRESET";
export const GONE = 410 as HttpStatus;

export const csgRefusal = (status: HttpStatus, responseBody: unknown = undocumentedRefusal()): HttpError =>
    new HttpError({
        message: `Request failed with status code ${status}`,
        status,
        code: status >= HttpStatus.INTERNAL_SERVER_ERROR ? SERVER_ERROR_CODE : CLIENT_ERROR_CODE,
        responseBody,
    });

const networkFailure = (message: string, code: string): HttpError =>
    new HttpError({ message, code, responded: false, cause: Object.assign(new Error(message), { code }) });

export const rateLimited = () => csgRefusal(HttpStatus.TOO_MANY_REQUESTS, documentedRateLimit());
export const serverError = () => csgRefusal(HttpStatus.INTERNAL_SERVER_ERROR);
export const lockTimedOut = () => csgRefusal(HttpStatus.BAD_REQUEST, lockTimeout());
export const itemTaken = () => csgRefusal(GONE, itemUnavailable());
export const networkDown = () => networkFailure("getaddrinfo ENOTFOUND csgoempire.com", HOST_NOT_FOUND);
export const replyLost = () => networkFailure("socket hang up", CONNECTION_RESET);
