import { createRequire } from "node:module";
import SteamCommunity from "steamcommunity";
import SteamID from "steamid";
import { SteamRetry } from "@/contexts/delivery/external/steam/steam-retry";
import { STEAM_OFFER_STATE } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import {
    STEAM_TEXTS,
    steamItemServerDown,
    steamNewDevice,
    steamNoConfirmation,
    steamNotLoggedIn,
    steamOfferLimit,
    steamOfferNotActive,
    steamRateLimited,
    steamSocketClosed,
    steamStateUnread,
    steamTargetCannotTrade,
    steamTradeBan,
} from "./__mocks__/steam-errors.mock";

type HttpAnswer = { status: number; body?: object };
type AnswerCallback = (error: Error | null, response: { statusCode: number }, body?: object) => void;
type SteamFailure = Error & { eresult?: number; cause?: string };

const RealOffer = createRequire(import.meta.url)("steam-tradeoffer-manager/lib/classes/TradeOffer.js");
const OFFER_ID = "6900000001";
const NO_NETWORK_TIME_OFFSET = 0;
const PARTNER = new SteamID("76561195000000077");

const realOffer = ({ status, body }: HttpAnswer, state: number = STEAM_OFFER_STATE.ACTIVE) => {
    const answer = (_url: string, _options: object, callback: AnswerCallback) =>
        callback(null, { statusCode: status }, body);
    const community = { httpRequestPost: answer, getSessionID: () => "session", _notifySessionExpired: () => {} };
    const getOffer = (_id: string, callback: (error: Error) => void) => callback(steamRateLimited());
    const manager = { _community: community, _notifySessionExpired: () => {}, doPoll: () => {}, getOffer };
    return Object.assign(new RealOffer(manager, PARTNER), { id: OFFER_ID, state });
};
const failureOfAccept = (answer: HttpAnswer, state?: number): Promise<SteamFailure> =>
    new Promise((resolve) => realOffer(answer, state).accept(false, resolve));
const visible = ({ message, eresult, cause }: SteamFailure) => ({ message, eresult, cause });
const attemptsOn = async (error: Error): Promise<number> => {
    const action = jest.fn(() => Promise.reject(error));
    const retry = new SteamRetry({ baseDelayMs: 0, maxAttempts: 2, sleep: async () => {} });
    await retry.run(action).catch(() => {});
    return action.mock.calls.length;
};

describe("Steam errors and the real libraries", () => {
    it.each([
        [STEAM_TEXTS.tradeBan, steamTradeBan()],
        [STEAM_TEXTS.newDevice, steamNewDevice()],
        [STEAM_TEXTS.targetCannotTrade, steamTargetCannotTrade()],
        [STEAM_TEXTS.offerLimit, steamOfferLimit()],
        [STEAM_TEXTS.itemServer, steamItemServerDown()],
    ])("Should carry the message, eresult and cause the library gives for: %s", async (strError, fake) => {
        const real = await failureOfAccept({ status: 500, body: { strError } });

        expect(visible(fake as SteamFailure)).toEqual(visible(real));
    });

    it("Should carry the library's message for a limited, logged out or late accept", async () => {
        const { CANCELED } = STEAM_OFFER_STATE;

        expect((await failureOfAccept({ status: 429 })).message).toBe(steamRateLimited().message);
        expect((await failureOfAccept({ status: 403 })).message).toBe(steamNotLoggedIn().message);
        expect((await failureOfAccept({ status: 200, body: {} }, CANCELED)).message).toBe(
            steamOfferNotActive(OFFER_ID).message,
        );
    });

    it("Should carry the library's message when Steam accepted and the state could not be read", async () => {
        const real = await failureOfAccept({ status: 200, body: { tradeid: "1" } });

        expect(real.message).toBe(steamStateUnread(steamRateLimited().message).message);
    });

    it("Should carry the library's message for a missing mobile confirmation", async () => {
        const community = new SteamCommunity();
        const none = (_time: number, _key: unknown, callback: (error: null, list: never[]) => void) =>
            callback(null, []);
        Object.assign(community, { getConfirmations: none, _timeOffset: NO_NETWORK_TIME_OFFSET });

        const real = await new Promise<Error | null>((resolve) =>
            community.acceptConfirmationForObject("aWRlbnRpdHk=", OFFER_ID, resolve),
        );

        expect(real?.message).toBe(steamNoConfirmation(OFFER_ID).message);
    });

    it.each([steamRateLimited(), steamNotLoggedIn(), steamStateUnread(steamRateLimited().message)])(
        "Should be retried by our adapter: %s",
        async (error) => {
            expect(await attemptsOn(error)).toBe(2);
        },
    );

    it.each([steamTradeBan(), steamNewDevice(), steamTargetCannotTrade(), steamOfferLimit()])(
        "Should not be retried by our adapter: %s",
        async (error) => {
            expect(await attemptsOn(error)).toBe(1);
        },
    );

    it.failing("Should be retried by our adapter when the connection closes: socket hang up", async () => {
        expect(await attemptsOn(steamSocketClosed())).toBe(2);
    });
});
