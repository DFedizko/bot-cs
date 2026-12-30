import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import type { SteamLibraryItem } from "@/contexts/delivery/external/steam/steam-libraries";
import { SELLER_STEAM_ID } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { patternProperty, steamProperties } from "@/contexts/delivery/__builders__/steam-asset-properties.builder";
import { steamEconItem } from "./__mocks__/steam-trade-offer.mock";
import { realSteamSession } from "./__builders__/steam-trade-session.builder";
import { steamNotLoggedIn } from "./network/__mocks__/steam-errors.mock";
import { SteamNetworkFake, type NetworkOffer } from "./network/steam-network.fake";

const US = "76561195000000042";
const LOGIN = "login";
const INVENTORY = "getInventoryContents";
const ANY_INVENTORY = /^getInventoryContents$/;
const PROTECTED_CONTEXT = "16";
const OTHER_PATTERN = 7;
const MAX_ATTEMPTS = 4;

const skin = (overrides: Partial<SteamLibraryItem> = {}): SteamLibraryItem => ({
    ...steamEconItem(),
    asset_properties: steamProperties(),
    ...overrides,
});
const accepted = (...gives: SteamLibraryItem[]): NetworkOffer => {
    const offer = steam.offer({ from: SELLER_STEAM_ID, to: US, gives });
    steam.accept(offer);
    return offer;
};
const loggedIn = async () => {
    const session = realSteamSession(container, steam.librariesFor(US), MAX_ATTEMPTS);
    await session.getWebAccessToken();
    steam.calls.length = 0;
    return session;
};

let container: Container;
let steam: SteamNetworkFake;

describe("SteamTradeSessionAdapter reading a received item's properties", () => {
    beforeEach(() => {
        container = testContainer();
        steam = new SteamNetworkFake();
        steam.join(US);
        steam.join(SELLER_STEAM_ID);
    });

    it("Should find the item by the new asset id the trade gave it", async () => {
        const { id } = accepted(skin());
        const session = await loggedIn();

        const properties = await session.readReceivedProperties(id);

        expect(properties).toEqual(steamProperties());
    });

    it("Should tell two copies of the same skin apart", async () => {
        accepted(skin());
        const { id } = accepted(skin({ asset_properties: [patternProperty(OTHER_PATTERN)] }));
        const session = await loggedIn();

        const properties = await session.readReceivedProperties(id);

        expect(properties).toEqual([patternProperty(OTHER_PATTERN)]);
    });

    it("Should look in the tradable inventory when the item left the one the trade put it in", async () => {
        const { id } = accepted(skin({ contextid: PROTECTED_CONTEXT }));
        steam.itemsOf(US)[0].contextid = "2";
        const session = await loggedIn();

        const properties = await session.readReceivedProperties(id);

        expect(properties).toEqual(steamProperties());
    });

    it.each([
        { problem: "Steam sent no properties", gives: [steamEconItem()] },
        { problem: "the offer brought several items", gives: [skin(), skin()] },
    ])("Should read nothing when $problem", async ({ gives }) => {
        const { id } = accepted(...gives);
        const session = await loggedIn();

        const properties = await session.readReceivedProperties(id);

        expect(properties).toEqual([]);
    });

    it("Should read nothing when the inventory doesn't show the item", async () => {
        const { id } = accepted(skin());
        steam.hidesArrivals = true;
        const session = await loggedIn();

        const properties = await session.readReceivedProperties(id);

        expect(properties).toEqual([]);
    });

    it("Should never log in just for this", async () => {
        const { id } = accepted(skin());
        const session = realSteamSession(container, steam.librariesFor(US));

        const properties = await session.readReceivedProperties(id);

        expect({ properties, calls: steam.calls }).toEqual({ properties: [], calls: [] });
    });

    it("Should ask only once and not log in again when the inventory fails", async () => {
        const { id } = accepted(skin());
        const session = await loggedIn();
        steam.failures.failNext(ANY_INVENTORY, steamNotLoggedIn());

        await expect(session.readReceivedProperties(id)).rejects.toThrow("Not Logged In");

        expect(steam.calls.filter((call) => [INVENTORY, LOGIN].includes(call))).toEqual([INVENTORY]);
    });
});
