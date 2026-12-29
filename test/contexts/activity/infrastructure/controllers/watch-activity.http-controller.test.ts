import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { ClockFakeAdapter } from "@/packages/external/clock/clock.fake-adapter";
import { ACTIVITY_FEED, WATCH_ACTIVITY_CONTROLLER } from "@/contexts/activity/external/di/activity.identifiers";
import { activityMessageSchema } from "@/contexts/activity/external/validation/watch-activity.response-schema";
import { AuthenticatorFakeAdapter } from "@/packages/external/auth/authenticator.fake-adapter";
import { AUTHENTICATOR } from "@/packages/external/auth/auth.identifiers";
import { CLOCK, HTTP_SERVER } from "@/packages/external/di/packages.identifiers";
import { listenOnAnyPort } from "@/packages/external/http/__builders__/any-port.builder";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import {
    ACCOUNT_ID,
    decided,
    followed,
    ITEM_ID,
    OPENING_PRICE,
    placed,
    refused,
    RIVAL_BID,
    purchase,
} from "../../application/__builders__/commands.builder";
import { happen } from "../../application/__builders__/activity.builder";

const PATH = `/accounts/${ACCOUNT_ID}/activity?timeZone=America/Sao_Paulo`;
const NO_SESSION = null;

let container: Container;

const get = async (path = PATH, headers: Record<string, string> = {}): Promise<Response> => {
    await container.getAsync(WATCH_ACTIVITY_CONTROLLER);
    return fetch(`http://localhost:${listenOnAnyPort(container.get(HTTP_SERVER))}${path}`, { headers });
};
const fieldOf = (event: string, name: string): string | undefined =>
    event
        .split("\n")
        .find((line) => line.startsWith(name))
        ?.slice(name.length);
const readEvent = async (response: Response) => {
    const { value } = await response.body!.getReader().read();
    const event = new TextDecoder().decode(value);
    return {
        id: fieldOf(event, "id: "),
        name: fieldOf(event, "event: "),
        data: JSON.parse(fieldOf(event, "data: ") ?? "null"),
    };
};
const happenOneOfEachKind = (): Promise<void> =>
    happen(
        container,
        decided(),
        refused(),
        placed(OPENING_PRICE),
        followed("other", RIVAL_BID),
        purchase("bought", { itemId: "another-item" }),
    );

describe("WatchActivityHttpController", () => {
    beforeEach(() => {
        container = testContainer();
        container.rebind(CLOCK).toConstantValue(new ClockFakeAdapter());
    });

    afterEach(async () => {
        await container.get(HTTP_SERVER).close();
    });

    it("Should stream the present state first, as documented", async () => {
        await happenOneOfEachKind();

        const response = await get();
        const event = await readEvent(response);

        expect(response.headers.get("content-type")).toBe("text/event-stream");
        expect(event).toMatchObject({
            name: "state",
            data: { skins: [{ itemId: ITEM_ID }, { itemId: "another-item" }] },
        });
        expect(activityMessageSchema.safeParse(event).error).toBeUndefined();
    });

    it("Should go on after the last event the browser got", async () => {
        await happenOneOfEachKind();
        const { id } = container.get(ACTIVITY_FEED).presentOf(ACCOUNT_ID).latest.at(-3)!;

        const event = await readEvent(await get(PATH, { "last-event-id": id }));

        expect(event).toMatchObject({ name: "outbid", data: { highestBidCents: RIVAL_BID } });
        expect(activityMessageSchema.safeParse(event).error).toBeUndefined();
    });

    it("Should answer 400 to an unknown time zone", async () => {
        const response = await get(`/accounts/${ACCOUNT_ID}/activity?timeZone=Mars`);

        expect(response.status).toBe(HttpStatus.BAD_REQUEST);
    });

    it("Should answer 401 without a session, and nothing of the activity", async () => {
        container.rebind(AUTHENTICATOR).toConstantValue(new AuthenticatorFakeAdapter(NO_SESSION));
        await happenOneOfEachKind();

        const response = await get();

        expect(response.status).toBe(HttpStatus.UNAUTHORIZED);
        expect(await response.text()).not.toContain("skins");
    });
});
