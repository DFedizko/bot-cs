import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { ACTIVITY_LOG, WATCH_ACTIVITY_CONTROLLER } from "@/contexts/activity/external/di/activity.identifiers";
import { activityMessageSchema } from "@/contexts/activity/external/validation/watch-activity.response-schema";
import { AuthenticatorFakeAdapter } from "@/packages/external/auth/authenticator.fake-adapter";
import { AUTHENTICATOR } from "@/packages/external/auth/auth.identifiers";
import { HTTP_SERVER } from "@/packages/external/di/packages.identifiers";
import { listenOnAnyPort } from "@/packages/external/http/__builders__/any-port.builder";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { ACCOUNT_ID, decided, highest, placed, trade } from "../../application/__builders__/entries.builder";

const PATH = `/accounts/${ACCOUNT_ID}/activity?timeZone=America/Sao_Paulo`;
const NO_SESSION = null;

let container: Container;

const get = async (path = PATH, headers: Record<string, string> = {}): Promise<Response> => {
    await container.getAsync(WATCH_ACTIVITY_CONTROLLER);
    return fetch(`http://localhost:${listenOnAnyPort(container.get(HTTP_SERVER))}${path}`, { headers });
};
const readEvent = async (response: Response) => {
    const { value } = await response.body!.getReader().read();
    const lines = new TextDecoder().decode(value).split("\n\n")[0]!.split("\n");
    const field = (name: string) => lines.find((line) => line.startsWith(`${name}: `))?.slice(name.length + 2);
    return { id: field("id"), name: field("event"), data: JSON.parse(field("data") ?? "null") };
};
const happen = () =>
    [decided(), placed(1_000), highest("outbid", 1_010), trade("bought", { itemId: "2" })].forEach((entry, index) =>
        container.get(ACTIVITY_LOG).append({ key: String(index), entry }),
    );

describe("WatchActivityHttpController", () => {
    beforeEach(() => {
        container = testContainer();
    });

    afterEach(async () => {
        await container.get(HTTP_SERVER).close();
    });

    it("Should stream the present state first, as documented", async () => {
        happen();

        const response = await get();
        const event = await readEvent(response);

        expect(response.headers.get("content-type")).toBe("text/event-stream");
        expect(event).toMatchObject({ name: "state", data: { skins: [{}, {}], entries: [{}, {}, {}, {}] } });
        expect(activityMessageSchema.safeParse(event).error).toBeUndefined();
    });

    it("Should go on after the last event the browser got", async () => {
        happen();
        const { id } = container.get(ACTIVITY_LOG).snapshotOf(ACCOUNT_ID).latest[1]!;

        const event = await readEvent(await get(PATH, { "last-event-id": id }));

        expect(event).toMatchObject({ name: "outbid", data: { highestBidCents: 1_010 } });
        expect(activityMessageSchema.safeParse(event).error).toBeUndefined();
    });

    it("Should answer 400 to an unknown time zone", async () => {
        const response = await get(`/accounts/${ACCOUNT_ID}/activity?timeZone=Mars`);

        expect(response.status).toBe(HttpStatus.BAD_REQUEST);
    });

    it("Should answer 401 without a session, and nothing of the activity", async () => {
        container.rebind(AUTHENTICATOR).toConstantValue(new AuthenticatorFakeAdapter(NO_SESSION));
        happen();

        const response = await get();

        expect(response.status).toBe(HttpStatus.UNAUTHORIZED);
        expect(await response.text()).not.toContain("skins");
    });
});
