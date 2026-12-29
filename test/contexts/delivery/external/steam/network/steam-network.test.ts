import type { SteamLibraryOffer } from "@/contexts/delivery/external/steam/steam-libraries";
import { STEAM_OFFER_STATE } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import { BUYER_STEAM_ID, BUYER_TRADE_URL } from "@/contexts/delivery/domain/__builders__/sale.builder";
import { steamEconItem } from "../__mocks__/steam-trade-offer.mock";
import { SteamNetworkFake } from "./steam-network.fake";
import {
    steamNoConfirmation,
    steamNoConnection,
    steamOfferNotActive,
    steamOfferNotFound,
    steamOfferUnavailable,
} from "./__mocks__/steam-errors.mock";

const US = "76561195000000042";
const LOST_MS = 5 * 60_000;
const IDENTITY_SECRET = "aWRlbnRpdHk=";

let steam: SteamNetworkFake;

const answerOf = <T>(call: (callback: (error: Error | null, result: T) => void) => void): Promise<T> =>
    new Promise((resolve, reject) => call((error, result) => (error ? reject(error) : resolve(result))));
const offerSeenBy = (steamId: string, id: string) =>
    answerOf<SteamLibraryOffer>((callback) => steam.librariesFor(steamId).manager.getOffer(id, callback));
const sendOurItem = async (): Promise<SteamLibraryOffer> => {
    const offer = steam.librariesFor(US).manager.createOffer(BUYER_TRADE_URL);
    offer.addMyItem(steamEconItem());
    await answerOf((callback) => offer.send(callback));
    return offer;
};
const confirm = (id: string) =>
    answerOf<void>((callback) =>
        steam.librariesFor(US).community.acceptConfirmationForObject(IDENTITY_SECRET, id, callback as () => void),
    );

describe("Fake Steam shared by several accounts", () => {
    beforeEach(() => {
        steam = new SteamNetworkFake();
        steam.join(US, [steamEconItem()]);
        steam.join(BUYER_STEAM_ID);
    });

    it("Should show a sent offer to the buyer only after the mobile confirmation", async () => {
        const offer = await sendOurItem();
        expect(offer.state).toBe(STEAM_OFFER_STATE.CREATED_NEEDS_CONFIRMATION);

        await confirm(offer.id!);

        expect((await offerSeenBy(BUYER_STEAM_ID, offer.id!)).state).toBe(STEAM_OFFER_STATE.ACTIVE);
    });

    it("Should move an accepted item and give it a new asset id", async () => {
        const sent = await sendOurItem();
        await confirm(sent.id!);
        const received = await offerSeenBy(BUYER_STEAM_ID, sent.id!);
        const status = await answerOf((callback) => received.accept(false, callback));

        expect(status).toBe("accepted");
        expect(steam.itemsOf(US)).toEqual([]);
        expect(steam.itemsOf(BUYER_STEAM_ID)).toEqual([steamEconItem({ assetid: expect.any(String) })]);
        expect(steam.itemsOf(BUYER_STEAM_ID)[0].assetid).not.toBe(steamEconItem().assetid);
    });

    it("Should refuse to accept or decline an offer that is no longer active", async () => {
        const offer = steam.offer({ from: BUYER_STEAM_ID, to: US }, STEAM_OFFER_STATE.CANCELED);
        const seen = await offerSeenBy(US, offer.id);

        await expect(answerOf((callback) => seen.accept(false, callback))).rejects.toEqual(
            steamOfferNotActive(offer.id),
        );
        await expect(answerOf<void>((callback) => seen.decline(callback as () => void))).rejects.toEqual(
            steamOfferUnavailable(offer.id),
        );
    });

    it("Should refuse to log in with NoConnection until a lost connection is back", async () => {
        jest.useFakeTimers();
        const { client } = steam.librariesFor(US);
        const errors: Error[] = [];
        client.on("error", (error) => errors.push(error));
        steam.loseConnectionOf(US, LOST_MS);
        client.logOn();
        await Promise.resolve();
        jest.advanceTimersByTime(LOST_MS);
        client.logOn();
        await Promise.resolve();
        jest.useRealTimers();

        expect(errors).toEqual([steamNoConnection(), steamNoConnection()]);
        expect(errors[0]).toMatchObject({ message: "NoConnection", eresult: 3 });
    });

    it("Should leave the client logged out after a lost connection, as steam-user does", async () => {
        const { client } = steam.librariesFor(US);
        client.on("error", () => {});
        client.logOn();
        await new Promise((resolve) => client.once("webSession", resolve));
        steam.dropConnectionOf(US, steamNoConnection());

        expect(client.steamID).toBeNull();
    });

    it("Should not find an offer or a confirmation it does not have", async () => {
        await expect(offerSeenBy(US, "1")).rejects.toEqual(steamOfferNotFound());
        await expect(confirm("1")).rejects.toEqual(steamNoConfirmation("1"));
    });
});
