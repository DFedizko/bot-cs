import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { STEAM_OFFER_STATE, type SteamTradeOffer } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import { OTHER_STEAM_ID } from "@/contexts/delivery/domain/__builders__/received-offer.builder";
import {
    acceptedOffers,
    CASE,
    FIRST_ASSET,
    givenPurchasesSent,
    itemOf,
    learnPurchases,
    offerOf,
    purchaseOf,
    SECOND_ASSET,
    sendRounds,
    SKIN,
    steamOf,
    type ItemKind,
} from "../__builders__/purchase-flow.builder";

const KINDS = [{ item: CASE }, { item: SKIN }];
const SWAPPED_ASSET = "901";
const OTHER_APP_ID = 440;
const HOLD_ENDS_AT = Date.parse("2027-01-01T00:00:00Z");
const CHEAPER = "Kilowatt Case";
const lookAlikeOf = (item: ItemKind) => `${item.marketName} `;
const assetSentFor = (item: ItemKind) => (item.commodity ? SWAPPED_ASSET : FIRST_ASSET);
const renamed = (item: ItemKind, name: string) => [itemOf(item, SWAPPED_ASSET, { name, market_hash_name: name })];

type Scam = { scam: string; change: (item: ItemKind) => Partial<SteamTradeOffer> };

const SCAMS: Scam[] = [
    { scam: "a stranger sends the right item", change: () => ({ partner: OTHER_STEAM_ID }) },
    { scam: "the seller sends a cheaper item", change: (item) => ({ itemsToReceive: renamed(item, CHEAPER) }) },
    {
        scam: "the seller sends an item with a look-alike name",
        change: (item) => ({ itemsToReceive: renamed(item, lookAlikeOf(item)) }),
    },
    {
        scam: "the seller adds an extra item",
        change: (item) => ({ itemsToReceive: [itemOf(item, assetSentFor(item)), itemOf(item, "999")] }),
    },
    { scam: "the seller asks for one of ours", change: (item) => ({ itemsToGive: [itemOf(item, "777")] }) },
    {
        scam: "the item belongs to another app",
        change: (item) => ({ itemsToReceive: [itemOf(item, assetSentFor(item), { appid: OTHER_APP_ID })] }),
    },
    { scam: "the offer has a trade hold", change: () => ({ escrowEndsAt: HOLD_ENDS_AT }) },
];

let container: Container;

describe.each(KINDS)("Receiving a bought $item.kind in a hard order", ({ item }) => {
    const purchases = [purchaseOf(item, FIRST_ASSET), purchaseOf(item, SECOND_ASSET)];
    const [first] = purchases;

    beforeEach(async () => {
        container = testContainer();
        await givenPurchasesSent(container, purchases);
    });

    it.each(SCAMS)("Should refuse and still wait for the right offer when $scam", async ({ change }) => {
        await learnPurchases(container, [first]);
        const scam = offerOf(item, "10", assetSentFor(item), change(item));

        await sendRounds(container, [[scam], [offerOf(item, "11", FIRST_ASSET)]]);

        expect(await acceptedOffers(container, [first])).toEqual(["11"]);
        expect(await steamOf(container).getOfferState("10")).not.toBe(STEAM_OFFER_STATE.ACCEPTED);
    });

    it("Should take only the exact item when the seller is unknown", async () => {
        await learnPurchases(container, [{ ...first, sellerSteamId: undefined }]);

        await sendRounds(container, [[offerOf(item, "10", SWAPPED_ASSET)], [offerOf(item, "11", FIRST_ASSET)]]);

        expect(await acceptedOffers(container, [first])).toEqual(["11"]);
    });

    it("Should accept an offer that came before the purchase was known", async () => {
        steamOf(container).receive(offerOf(item, "11", FIRST_ASSET));

        await learnPurchases(container, [first]);

        expect(await acceptedOffers(container, [first])).toEqual(["11"]);
    });

    it("Should settle a purchase known only after its offer was used for the first", async () => {
        await learnPurchases(container, [first]);
        await sendRounds(container, [[offerOf(item, "12", SECOND_ASSET)]]);
        await learnPurchases(container, purchases.slice(1));

        await sendRounds(container, [[offerOf(item, "11", FIRST_ASSET)]]);

        expect(await acceptedOffers(container, purchases)).toEqual(item.commodity ? ["12", "11"] : ["11", "12"]);
    });

    it.each([
        { scenario: "swapped offer and sends the exact one", cancelled: SWAPPED_ASSET, sent: FIRST_ASSET },
        { scenario: "exact offer and sends a swapped one", cancelled: FIRST_ASSET, sent: SWAPPED_ASSET },
    ])("Should look only at the new offer when the seller cancels the $scenario", async ({ cancelled, sent }) => {
        await learnPurchases(container, [first]);
        steamOf(container).receive(offerOf(item, "10", cancelled));
        steamOf(container).settle("10", STEAM_OFFER_STATE.CANCELED);

        await sendRounds(container, [[offerOf(item, "11", sent)]]);

        const isExpected = item.commodity || sent === FIRST_ASSET;
        expect(await acceptedOffers(container, [first])).toEqual([isExpected ? "11" : undefined]);
    });
});

describe("Receiving a bought skin after the seller cancelled a refused offer", () => {
    it("Should accept the exact one sent next", async () => {
        const purchase = purchaseOf(SKIN, FIRST_ASSET);
        container = testContainer();
        await givenPurchasesSent(container, [purchase]);
        await learnPurchases(container, [purchase]);
        await sendRounds(container, [[offerOf(SKIN, "10", SWAPPED_ASSET)]]);
        steamOf(container).settle("10", STEAM_OFFER_STATE.CANCELED);

        await sendRounds(container, [[offerOf(SKIN, "11", FIRST_ASSET)]]);

        expect(await acceptedOffers(container, [purchase])).toEqual(["11"]);
    });
});
