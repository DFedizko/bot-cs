import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import type { SteamTradeOffer } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import { OTHER_STEAM_ID } from "@/contexts/delivery/domain/__builders__/received-offer.builder";
import { SECOND_ACCOUNT_ID } from "../../__builders__/tracking.builder";
import {
    acceptedOffers,
    CASE,
    checkOffers,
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
    THIRD_ASSET,
    type ItemKind,
} from "../__builders__/purchase-flow.builder";

type Accepted = (string | undefined)[];
type Rounds = (item: ItemKind) => SteamTradeOffer[][];
type Scenario = { scenario: string; assets: string[]; rounds: Rounds; forCase: Accepted; forSkin: Accepted };

const NONE = undefined;
const ONE = [FIRST_ASSET];
const TWO = [FIRST_ASSET, SECOND_ASSET];
const THREE = [FIRST_ASSET, SECOND_ASSET, THIRD_ASSET];
const exactFirst = (item: ItemKind) => offerOf(item, "11", FIRST_ASSET);
const exactSecond = (item: ItemKind) => offerOf(item, "12", SECOND_ASSET);
const swapped = (item: ItemKind) => offerOf(item, "13", "901");
const otherSwapped = (item: ItemKind) => offerOf(item, "14", "902");
const thirdSwapped = (item: ItemKind) => offerOf(item, "15", "903");

const SCENARIOS: Scenario[] = [
    {
        scenario: "one purchase, another copy",
        assets: ONE,
        rounds: (item) => [[swapped(item)]],
        forCase: ["13"],
        forSkin: [NONE],
    },
    {
        scenario: "two purchases, both exact, the first one first",
        assets: TWO,
        rounds: (item) => [[exactFirst(item)], [exactSecond(item)]],
        forCase: ["11", "12"],
        forSkin: ["11", "12"],
    },
    {
        scenario: "two purchases, both exact, the second one first",
        assets: TWO,
        rounds: (item) => [[exactSecond(item)], [exactFirst(item)]],
        forCase: ["11", "12"],
        forSkin: ["11", "12"],
    },
    {
        scenario: "two purchases, the exact one first, then a swapped one",
        assets: TWO,
        rounds: (item) => [[exactFirst(item)], [swapped(item)]],
        forCase: ["11", "13"],
        forSkin: ["11", NONE],
    },
    {
        scenario: "two purchases, a swapped one first, then an exact one",
        assets: TWO,
        rounds: (item) => [[swapped(item)], [exactFirst(item)]],
        forCase: ["13", "11"],
        forSkin: ["11", NONE],
    },
    {
        scenario: "two purchases, one exact and one swapped together",
        assets: TWO,
        rounds: (item) => [[swapped(item), exactSecond(item)]],
        forCase: ["13", "12"],
        forSkin: [NONE, "12"],
    },
    {
        scenario: "two purchases, both swapped, open together",
        assets: TWO,
        rounds: (item) => [[otherSwapped(item), swapped(item)]],
        forCase: ["13", "14"],
        forSkin: [NONE, NONE],
    },
    {
        scenario: "two purchases, both swapped, one after the other",
        assets: TWO,
        rounds: (item) => [[otherSwapped(item)], [swapped(item)]],
        forCase: ["14", "13"],
        forSkin: [NONE, NONE],
    },
    {
        scenario: "two purchases, the two assets crossed",
        assets: TWO,
        rounds: (item) => [[offerOf(item, "11", SECOND_ASSET), offerOf(item, "12", FIRST_ASSET)]],
        forCase: ["12", "11"],
        forSkin: ["12", "11"],
    },
    {
        scenario: "two purchases, three swapped offers",
        assets: TWO,
        rounds: (item) => [[swapped(item), otherSwapped(item), thirdSwapped(item)]],
        forCase: [NONE, NONE],
        forSkin: [NONE, NONE],
    },
    {
        scenario: "two purchases, the second one's exact offer and two swapped ones",
        assets: TWO,
        rounds: (item) => [[exactSecond(item), swapped(item), otherSwapped(item)]],
        forCase: [NONE, "12"],
        forSkin: [NONE, "12"],
    },
    {
        scenario: "three purchases, only two swapped offers so far",
        assets: THREE,
        rounds: (item) => [[swapped(item), otherSwapped(item)]],
        forCase: ["13", "14", NONE],
        forSkin: [NONE, NONE, NONE],
    },
    {
        scenario: "three purchases, two swapped offers, then the third",
        assets: THREE,
        rounds: (item) => [[swapped(item), otherSwapped(item)], [offerOf(item, "16", THIRD_ASSET)]],
        forCase: ["13", "14", "16"],
        forSkin: [NONE, NONE, "16"],
    },
    {
        scenario: "one purchase, an exact and a swapped offer",
        assets: ONE,
        rounds: (item) => [[swapped(item), exactFirst(item)]],
        forCase: ["11"],
        forSkin: ["11"],
    },
    {
        scenario: "one purchase, two swapped offers",
        assets: ONE,
        rounds: (item) => [[swapped(item), otherSwapped(item)]],
        forCase: [NONE],
        forSkin: [NONE],
    },
    {
        scenario: "both items in a single offer",
        assets: TWO,
        rounds: (item) => [
            [offerOf(item, "11", FIRST_ASSET, { itemsToReceive: TWO.map((asset) => itemOf(item, asset)) })],
        ],
        forCase: [NONE, NONE],
        forSkin: [NONE, NONE],
    },
];

const KINDS = [
    { item: CASE, expectedOf: (scenario: Scenario) => scenario.forCase },
    { item: SKIN, expectedOf: (scenario: Scenario) => scenario.forSkin },
];

let container: Container;

describe.each(KINDS)("Receiving a bought $item.kind", ({ item, expectedOf }) => {
    beforeEach(() => {
        container = testContainer();
    });

    it.each(SCENARIOS)("Should settle $scenario", async (scenario) => {
        const purchases = scenario.assets.map((asset) => purchaseOf(item, asset));
        await givenPurchasesSent(container, purchases);
        await learnPurchases(container, purchases);

        await sendRounds(container, scenario.rounds(item));

        expect(await acceptedOffers(container, purchases)).toEqual(expectedOf(scenario));
    });

    it("Should take each seller's offer only for the purchase from that seller", async () => {
        const purchases = [
            purchaseOf(item, FIRST_ASSET),
            purchaseOf(item, SECOND_ASSET, { sellerSteamId: OTHER_STEAM_ID }),
        ];
        await givenPurchasesSent(container, purchases);
        await learnPurchases(container, purchases);
        const [firstAsset, secondAsset] = item.commodity ? ["901", "902"] : TWO;

        await sendRounds(container, [
            [offerOf(item, "11", secondAsset, { partner: OTHER_STEAM_ID }), offerOf(item, "12", firstAsset)],
        ]);

        expect(await acceptedOffers(container, purchases)).toEqual(["12", "11"]);
    });

    it("Should take nothing when one seller sends the items of two sellers", async () => {
        const purchases = [
            purchaseOf(item, FIRST_ASSET),
            purchaseOf(item, SECOND_ASSET, { sellerSteamId: OTHER_STEAM_ID }),
        ];
        await givenPurchasesSent(container, purchases);
        await learnPurchases(container, purchases);

        await sendRounds(container, [[swapped(item), otherSwapped(item)]]);

        expect(await acceptedOffers(container, purchases)).toEqual([NONE, NONE]);
    });

    it("Should never mix two of our accounts", async () => {
        const purchases = [
            purchaseOf(item, FIRST_ASSET),
            purchaseOf(item, SECOND_ASSET, { accountId: SECOND_ACCOUNT_ID }),
        ];
        await givenPurchasesSent(container, purchases);
        await learnPurchases(container, purchases);
        steamOf(container).receive(exactFirst(item));
        steamOf(container, SECOND_ACCOUNT_ID).receive(exactSecond(item));

        await checkOffers(container);

        expect(await acceptedOffers(container, purchases)).toEqual(["11", "12"]);
    });

    it("Should not count another account's purchase as open", async () => {
        const purchases = [
            purchaseOf(item, FIRST_ASSET),
            purchaseOf(item, SECOND_ASSET, { accountId: SECOND_ACCOUNT_ID }),
        ];
        await givenPurchasesSent(container, purchases);
        await learnPurchases(container, purchases);

        await sendRounds(container, [[swapped(item), otherSwapped(item)]]);

        expect(await acceptedOffers(container, purchases)).toEqual([NONE, NONE]);
    });
});

describe("Receiving a bought case and a bought skin from one seller", () => {
    it("Should give each purchase its own item", async () => {
        container = testContainer();
        const purchases = [purchaseOf(CASE, FIRST_ASSET), purchaseOf(SKIN, SECOND_ASSET)];
        await givenPurchasesSent(container, purchases);
        await learnPurchases(container, purchases);

        await sendRounds(container, [[exactSecond(SKIN), swapped(CASE)]]);

        expect(await acceptedOffers(container, purchases)).toEqual(["13", "12"]);
    });
});
