import { HttpResponse, http } from "msw";
import { TEST_BOT_API_URL } from "@/__builders__/test-bot-api-url";
import { BOT_API_FAILURE } from "@/__mocks__/bot-api-failure.mock";

const TOO_MANY_REQUESTS = { code: "TOO_MANY_REQUESTS", message: "Too many attempts to sign in; wait a few seconds" };
const SESSION_URL = `${TEST_BOT_API_URL}/auth/session`;
const SIGN_IN_URL = `${TEST_BOT_API_URL}/auth/sign-in`;
const SIGN_OUT_URL = `${TEST_BOT_API_URL}/auth/sign-out`;

export const AUTH_FAILURES = {
    sessionUnreachable: () => http.get(SESSION_URL, () => HttpResponse.error()),
    signInUnreachable: () => http.post(SIGN_IN_URL, () => HttpResponse.error()),
    signInTooOften: () => http.post(SIGN_IN_URL, () => HttpResponse.json(TOO_MANY_REQUESTS, { status: 429 })),
    signOutBroken: () => http.post(SIGN_OUT_URL, () => HttpResponse.json(BOT_API_FAILURE, { status: 500 })),
};
