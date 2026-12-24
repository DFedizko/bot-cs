import type { Validator } from "../../validation/validator";
import { HealthStatus, type HealthResponse } from "../health/health.response";
import { HttpStatus } from "../http-status";
import { HttpErrorResponseDocs } from "./http-error.response-docs";
import type { HttpRouteDoc } from "./http-route.doc";

const HEALTH_TAG = "Health";
const BOT_STARTING: HealthResponse = { status: HealthStatus.STARTING };

export const BOT_READY: HealthResponse = { status: HealthStatus.READY };

export const healthDoc = (body: Validator<unknown>): HttpRouteDoc => ({
    summary: "Check that the bot is ready",
    description:
        "Tells whether the bot finished starting. The API answers before the CSGOEmpire session, the account and the tracking are ready; until then this route answers 503. It says nothing about CSGOEmpire or Steam being reachable afterwards.",
    tags: [HEALTH_TAG],
    responses: [
        {
            status: HttpStatus.OK,
            description: "The bot finished starting",
            body,
            examples: { ready: { summary: "The bot is ready", value: BOT_READY } },
        },
        {
            status: HttpStatus.SERVICE_UNAVAILABLE,
            description: "The bot is still starting; try again later",
            body,
            examples: { starting: { summary: "The bot is starting", value: BOT_STARTING } },
        },
        HttpErrorResponseDocs.internalError(),
    ],
});
