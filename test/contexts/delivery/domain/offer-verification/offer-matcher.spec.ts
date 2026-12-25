import type { Delivery } from "@/contexts/delivery/domain/delivery/delivery";
import { OfferMatcher } from "@/contexts/delivery/domain/offer-verification/offer-matcher";
import type { ReceivedOffer } from "@/contexts/delivery/domain/offer-verification/received-offer";
import { ASSET_ID, awaitingDelivery, caseItem, TRADE_ID } from "../__builders__/delivery.builder";
import { caseCopy, OTHER_ASSET_ID, OTHER_STEAM_ID, receivedOffer } from "../__builders__/received-offer.builder";

const SWAPPED_ASSETS = ["501", "502", "503"];
const SHORTER_ID = "999";
const LONGER_ID = "1000";
const OTHER_CASE = { ...caseItem(OTHER_ASSET_ID), marketName: "Kilowatt Case" };

const casePurchase = (tradeId: number, assetId: string, overrides = {}): Delivery =>
    awaitingDelivery({ tradeId, expectedItem: caseItem(assetId), ...overrides });
const caseOffer = (id: string, assetId: string): ReceivedOffer =>
    receivedOffer({ id, itemsToReceive: [caseCopy({ assetId })] });

const mine = casePurchase(TRADE_ID, ASSET_ID);
const theirs = casePurchase(TRADE_ID + 1, OTHER_ASSET_ID);
const [firstCopy, secondCopy, thirdCopy] = SWAPPED_ASSETS.map((assetId, index) => caseOffer(`${index + 1}`, assetId));
const chosenId = (purchases: Delivery[], offers: ReceivedOffer[]) =>
    OfferMatcher.forDelivery(mine, purchases).choose(offers, offers)?.getId();

describe("OfferMatcher", () => {
    describe("choose", () => {
        it("Should choose nothing among no offers", () => {
            expect(chosenId([mine], [])).toBeUndefined();
        });

        it("Should choose the exact asset over identical copies", () => {
            expect(chosenId([mine], [firstCopy, caseOffer("9", ASSET_ID), secondCopy])).toBe("9");
        });

        it("Should choose nothing between two offers of the exact asset", () => {
            expect(chosenId([mine, theirs], [caseOffer("8", ASSET_ID), caseOffer("9", ASSET_ID)])).toBeUndefined();
        });

        it("Should choose nothing between two copies for one purchase", () => {
            expect(chosenId([mine], [firstCopy, secondCopy])).toBeUndefined();
        });

        it("Should choose the lowest offer when as many copies as purchases wait", () => {
            expect(chosenId([mine, theirs], [secondCopy, firstCopy])).toBe(firstCopy.getId());
        });

        it("Should compare offer ids as numbers", () => {
            const offers = [caseOffer(LONGER_ID, "501"), caseOffer(SHORTER_ID, "502")];

            expect(chosenId([mine, theirs], offers)).toBe(SHORTER_ID);
        });

        it("Should choose nothing when more copies than purchases wait", () => {
            expect(chosenId([mine, theirs], [firstCopy, secondCopy, thirdCopy])).toBeUndefined();
        });

        it.each([
            { scenario: "of another item", other: awaitingDelivery({ tradeId: 2, expectedItem: OTHER_CASE }) },
            {
                scenario: "from another seller",
                other: casePurchase(2, OTHER_ASSET_ID, { sellerSteamId: OTHER_STEAM_ID }),
            },
            {
                scenario: "from an unknown seller",
                other: casePurchase(2, OTHER_ASSET_ID, { sellerSteamId: undefined }),
            },
        ])("Should not count a purchase $scenario", ({ other }) => {
            expect(chosenId([mine, other], [firstCopy, secondCopy])).toBeUndefined();
        });

        it("Should not count a purchase whose offer was already accepted", () => {
            const settled = casePurchase(TRADE_ID + 1, OTHER_ASSET_ID);
            settled.acceptOffer("7", false);

            expect(chosenId([mine, settled], [firstCopy, secondCopy])).toBeUndefined();
        });
    });

    describe("isReserved", () => {
        const isReserved = (purchases: Delivery[], offer: ReceivedOffer) =>
            OfferMatcher.forDelivery(mine, purchases).isReserved(offer);

        it("Should reserve the exact asset of another open purchase", () => {
            expect(isReserved([mine, theirs], caseOffer("1", OTHER_ASSET_ID))).toBe(true);
        });

        it("Should not reserve this purchase's own exact asset", () => {
            expect(isReserved([mine, theirs], caseOffer("1", ASSET_ID))).toBe(false);
        });

        it("Should not reserve a copy no purchase expects", () => {
            expect(isReserved([mine, theirs], firstCopy)).toBe(false);
        });

        it("Should reserve an offer another purchase accepted", () => {
            const settled = casePurchase(TRADE_ID + 1, OTHER_ASSET_ID);
            settled.acceptOffer(firstCopy.getId(), false);

            expect(isReserved([mine, settled], firstCopy)).toBe(true);
        });

        it("Should free the exact asset of a purchase that got another copy", () => {
            const settled = casePurchase(TRADE_ID + 1, OTHER_ASSET_ID);
            settled.acceptOffer(firstCopy.getId(), false);

            expect(isReserved([mine, settled], caseOffer("5", OTHER_ASSET_ID))).toBe(false);
        });
    });
});
