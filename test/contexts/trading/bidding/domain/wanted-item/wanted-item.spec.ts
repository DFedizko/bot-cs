import { buildWantedItem } from "@/contexts/trading/bidding/domain/wanted-item/__builders__/wanted-item.builder";
import { WantedItem } from "@/contexts/trading/bidding/domain/wanted-item/wanted-item";
import { EmptyWantedItemChangesError } from "@/contexts/trading/bidding/domain/wanted-item/errors/empty-wanted-item-changes.error";
import { DomainError } from "@/packages/error/domain-error";
import { maxForPercentage } from "./__builders__/max-for.builder";
import { MarketHashName } from "@/contexts/shared-kernel/domain/market-hash-name";
import { EmptyStringError } from "@/packages/error/empty-string.error";

const ACCOUNT_ID = 1;
const ITEM_NAME = "AWP | Asiimov (Field-Tested)";

const MATCHING_CANDIDATE = {
    value: 19400,
    referencePrice: 20000,
    aboveRecommendedPercentage: "-3",
};

const LONGEST_NAME = "A".repeat(MarketHashName.MAX_LENGTH);
const TOO_LONG_NAME = "A".repeat(MarketHashName.MAX_LENGTH + 1);

const namedItem = (name: string) => buildWantedItem({ accountId: ACCOUNT_ID, name, maxFor: maxForPercentage("-3") });

const asiimov = () => buildWantedItem({ accountId: ACCOUNT_ID, name: ITEM_NAME, maxFor: maxForPercentage("-3") });

const upToTenPercentOff = () =>
    buildWantedItem({ accountId: ACCOUNT_ID, name: ITEM_NAME, maxFor: maxForPercentage("-10") });

describe("Wanted Item", () => {
    it("Should create a wanted item", () => {
        const wantedItem = buildWantedItem({
            accountId: ACCOUNT_ID,
            name: "AWP | Asiimov (Field-Tested)",
            maxFor: maxForPercentage("-3"),
        });
        expect(wantedItem.getName()).toBe("AWP | Asiimov (Field-Tested)");
        expect(wantedItem.getMaxFor()).toEqual(maxForPercentage("-3"));
    });
    it("Should belong to the account that wants it", () => {
        const wantedItem = asiimov();

        expect(wantedItem.getAccountId()).toBe(ACCOUNT_ID);
    });
    it("Should reject an invalid account", () => {
        const create = () => buildWantedItem({ accountId: -1, name: ITEM_NAME, maxFor: maxForPercentage("-3") });

        expect(create).toThrow(DomainError);
    });
    it("Should be identified by the trimmed market hash name of the item", () => {
        const wantedItem = namedItem(` ${ITEM_NAME} `);

        expect(wantedItem.getId()).toBe(ITEM_NAME);
    });
    it("Should accept any market hash name up to its max length", () => {
        const wantedItem = namedItem(LONGEST_NAME);

        expect(wantedItem.getName()).toBe(LONGEST_NAME);
    });
    it("Should reject a blank name", () => {
        expect(() => namedItem("   ")).toThrow(EmptyStringError);
    });
    it("Should reject a name longer than a market hash name can be", () => {
        expect(() => namedItem(TOO_LONG_NAME)).toThrow(DomainError);
    });
    it("Should reject an added-at time before the epoch", () => {
        const create = () =>
            buildWantedItem({ accountId: ACCOUNT_ID, name: ITEM_NAME, maxFor: maxForPercentage("-3"), addedAt: -1 });

        expect(create).toThrow(DomainError);
    });
    describe("Should be edited", () => {
        it("With a new max for", () => {
            const wantedItem = asiimov();

            wantedItem.edit({ maxFor: maxForPercentage("-5") });

            expect(wantedItem.getMaxFor()).toEqual(maxForPercentage("-5"));
        });
    });
    describe("Should reject an edit", () => {
        it("With no changes", () => {
            const wantedItem = asiimov();

            const edit = () => wantedItem.edit({});

            expect(edit).toThrow(EmptyWantedItemChangesError);
        });
        it("With an invalid max for", () => {
            const wantedItem = asiimov();

            const edit = () => wantedItem.edit({ maxFor: maxForPercentage("a lot") });

            expect(edit).toThrow(DomainError);
        });
        it("Keeping the old max for when the new one is invalid", () => {
            const wantedItem = asiimov();

            const edit = () => wantedItem.edit({ maxFor: maxForPercentage("a lot") });

            expect(edit).toThrow(DomainError);
            expect(wantedItem.getMaxFor()).toEqual(maxForPercentage("-3"));
        });
    });
    describe("Should be switched", () => {
        it("On by default", () => {
            const wantedItem = asiimov();

            expect(wantedItem.isEnabled()).toBe(true);
        });
        it("Off when disabled", () => {
            const wantedItem = asiimov();

            wantedItem.disable();

            expect(wantedItem.isEnabled()).toBe(false);
        });
        it("Off when disabled twice", () => {
            const wantedItem = asiimov();
            wantedItem.disable();

            wantedItem.disable();

            expect(wantedItem.isEnabled()).toBe(false);
        });
        it("Back on when enabled after being disabled", () => {
            const wantedItem = asiimov();
            wantedItem.disable();

            wantedItem.enable();

            expect(wantedItem.isEnabled()).toBe(true);
        });
        it("On when enabled twice", () => {
            const wantedItem = asiimov();
            wantedItem.enable();

            wantedItem.enable();

            expect(wantedItem.isEnabled()).toBe(true);
        });
        it("Off keeping its settings", () => {
            const wantedItem = asiimov();

            wantedItem.disable();

            expect(wantedItem.getMaxFor()).toEqual(maxForPercentage("-3"));
        });
    });
    describe("Should skip evaluating an item when disabled", () => {
        it("Rejecting it only because it is disabled", () => {
            const wantedItem = asiimov();
            wantedItem.disable();

            const decision = wantedItem.evaluate(MATCHING_CANDIDATE);

            expect(decision).toMatchObject({
                approved: false,
                skipped: true,
                failures: [WantedItem.DISABLED_FAILURE],
            });
        });
        it("Evaluating it again once enabled", () => {
            const wantedItem = asiimov();
            wantedItem.disable();
            wantedItem.enable();

            const decision = wantedItem.evaluate(MATCHING_CANDIDATE);

            expect(decision).toMatchObject({ approved: true, skipped: false, failures: [] });
        });
    });
    describe("Should evaluate an item and approve", () => {
        it("With negative above recommended percentage", () => {
            const wantedItem = buildWantedItem({
                accountId: ACCOUNT_ID,
                name: "AWP | Asiimov (Field-Tested)",
                maxFor: maxForPercentage("-3"),
            });
            expect(
                wantedItem.evaluate({ value: 19400, referencePrice: 20000, aboveRecommendedPercentage: "-3" }),
            ).toMatchObject({
                approved: true,
                maxPrice: 19400,
                failures: [],
            });
        });
        it("With positive above recommended percentage", () => {
            const wantedItem = buildWantedItem({
                accountId: ACCOUNT_ID,
                name: "AWP | Asiimov (Field-Tested)",
                maxFor: maxForPercentage("3"),
            });
            expect(
                wantedItem.evaluate({ value: 20000, referencePrice: 20000, aboveRecommendedPercentage: "0" }),
            ).toMatchObject({
                approved: true,
                maxPrice: 20600,
                failures: [],
            });
        });
    });
    describe("Should evaluate an item and reject", () => {
        it("With a value above recommended recommended percentage", () => {
            const wantedItem = buildWantedItem({
                accountId: ACCOUNT_ID,
                name: "AWP | Asiimov (Field-Tested)",
                maxFor: maxForPercentage("-3"),
            });
            expect(
                wantedItem.evaluate({ value: 19600, referencePrice: 20000, aboveRecommendedPercentage: "-2" }),
            ).toMatchObject({
                approved: false,
                maxPrice: 19400,
                failures: ["AboveRecommendedPercentage(-3%)"],
            });
        });
        it("With a price above the max price even when the reported percentage passes", () => {
            const decision = upToTenPercentOff().evaluate({
                value: 90,
                referencePrice: 99,
                aboveRecommendedPercentage: "-10",
            });

            expect(decision).toMatchObject({ approved: false, maxPrice: 89, failures: ["AboveMaxPrice(89)"] });
        });
    });
    describe("Should evaluate an item priced exactly at the max price", () => {
        it("And approve it", () => {
            const decision = upToTenPercentOff().evaluate({
                value: 89,
                referencePrice: 99,
                aboveRecommendedPercentage: "-10",
            });

            expect(decision).toMatchObject({ approved: true, maxPrice: 89, failures: [] });
        });
    });
});
