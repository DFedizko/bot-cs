import { HttpErrorResponseDocs } from "@/packages/infrastructure/http/docs/http-error.response-docs";
import type { HttpRouteDoc } from "@/packages/infrastructure/http/docs/http-route.doc";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import type { Validator } from "@/packages/infrastructure/validation/validator";
import { BID_PLACED_EXAMPLE } from "./watch-activity.example";

const ACTIVITY_TAG = "Activity";
const EVENT_STREAM_TYPE = "text/event-stream";

const UNKNOWN_TIME_ZONE = {
    summary: "The time zone is not an IANA name",
    value: {
        code: "VALIDATION_ERROR",
        message: "Invalid input: timeZone",
        fields: [{ path: "timeZone", message: "Invalid time zone: expected an IANA name, such as America/Sao_Paulo" }],
    },
};

const TOO_MANY_STREAMS = {
    summary: "Too many pages are open",
    value: { code: "TOO_MANY_STREAMS", message: "Too many pages are open; close one and try again" },
};

export const watchActivityDoc = (body: Validator<unknown>): HttpRouteDoc => ({
    summary: "Watch what the bot sees and does",
    description: [
        "A stream of server-sent events that never ends by itself. The first event, `state`, is the present state; each later one is something that just happened, named by its `kind`. Every amount is in coin cents and every time in epoch milliseconds, by the bot's clock.",
        "The schema shows each event as one object: `id` and `name` are the event's `id` and `event` lines, `data` is its JSON. A `heartbeat` with the bot's time comes every few seconds.",
        "Everything about an item carries its `details`: what the marketplace told live, then what the catalog knows by market name (picture, type, rarity and wear, and the pictures of its stickers). The float, fade, blue and stickers kept in our trade record come only with the `state` event. Details can grow with a later event, so keep what you know and fill only what was null.",
        "After a cut, the browser sends the last id it got as `Last-Event-ID`: the stream goes on from there, or starts again with `state` when the bot no longer remembers it.",
    ].join("\n\n"),
    tags: [ACTIVITY_TAG],
    responses: [
        {
            status: HttpStatus.OK,
            description: "The live stream",
            contentType: EVENT_STREAM_TYPE,
            body,
            examples: { bidPlaced: { summary: "The bot answered another bidder", value: BID_PLACED_EXAMPLE } },
        },
        HttpErrorResponseDocs.badQuery(UNKNOWN_TIME_ZONE),
        HttpErrorResponseDocs.serviceUnavailable(TOO_MANY_STREAMS),
        HttpErrorResponseDocs.internalError(),
    ],
});
