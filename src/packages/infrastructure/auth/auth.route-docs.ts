import type { Validator } from "../validation/validator";
import { HttpErrorResponseDocs } from "../http/docs/http-error.response-docs";
import type { HttpRouteDoc } from "../http/docs/http-route.doc";
import { HttpStatus } from "../http/http-status";
import type { Session } from "./authenticator";
import type { SignInStart, SignInUrl } from "./sign-in-flow";

const AUTH_TAG = "Sign-in";
export const RETURN_OUTSIDE_APP = "Expected a path inside the app";

export const SESSION_EXAMPLE: Session = { expiresAt: 1_742_592_000_000 };
export const SIGN_IN_START_EXAMPLE: SignInStart = { returnTo: "/wanted-items" };
export const SIGN_IN_URL_EXAMPLE: SignInUrl = { url: "https://accounts.google.com/o/oauth2/v2/auth?state=example" };

const OUTSIDE_THE_APP = {
    summary: "The return path leaves the app",
    value: {
        code: "VALIDATION_ERROR",
        message: "Invalid input: returnTo",
        fields: [{ path: "returnTo", message: RETURN_OUTSIDE_APP }],
    },
};

export const TOO_MANY_SIGN_INS = {
    summary: "Too many attempts in a few seconds",
    value: { code: "TOO_MANY_REQUESTS", message: "Too many attempts to sign in; wait a few seconds" },
};

export const startSignInDoc = (body: Validator<unknown>): HttpRouteDoc => ({
    summary: "Start signing in with Google",
    description:
        "Answers with the Google page to open. It also sets a short-lived cookie, so only the browser that started can finish. Too many attempts in a few seconds answer 429.",
    tags: [AUTH_TAG],
    responses: [
        {
            status: HttpStatus.OK,
            description: "The Google page to send the person to",
            body,
            examples: { started: { summary: "The sign-in started", value: SIGN_IN_URL_EXAMPLE } },
        },
        HttpErrorResponseDocs.badRequest(OUTSIDE_THE_APP),
        HttpErrorResponseDocs.tooManyRequests(TOO_MANY_SIGN_INS),
        HttpErrorResponseDocs.internalError(),
    ],
});

export const finishSignInDoc: HttpRouteDoc = {
    summary: "Finish signing in with Google",
    description:
        "Google sends the browser here; nothing else should call it. It opens the session and returns to the app, or returns to the sign-in page with an error in the address.",
    tags: [AUTH_TAG],
    responses: [
        { status: HttpStatus.FOUND, description: "Back to the app, signed in or with an error" },
        HttpErrorResponseDocs.internalError(),
    ],
};

export const readSessionDoc = (body: Validator<unknown>): HttpRouteDoc => ({
    summary: "Read the session",
    description: "Tells until when the person stays signed in.",
    tags: [AUTH_TAG],
    responses: [
        {
            status: HttpStatus.OK,
            description: "The session of the person who asks",
            body,
            examples: { signedIn: { summary: "Someone is signed in", value: SESSION_EXAMPLE } },
        },
        HttpErrorResponseDocs.internalError(),
    ],
});

export const signOutDoc: HttpRouteDoc = {
    summary: "Sign out",
    description: "Ends the session on the server and takes its cookie out of the browser.",
    tags: [AUTH_TAG],
    responses: [{ status: HttpStatus.OK, description: "The session ended" }, HttpErrorResponseDocs.internalError()],
};
