import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import {
    WANTED_ITEM_CACHE,
    WANTED_ITEM_PERSISTED_REPO,
} from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { AccountId } from "@/contexts/shared-kernel/domain/account-id";
import { MarketHashName } from "@/contexts/shared-kernel/domain/market-hash-name";
import {
    maxForPercentage,
    maxForValue,
} from "@/contexts/trading/bidding/domain/wanted-item/__builders__/max-for.builder";
import { buildWantedItem } from "@/contexts/trading/bidding/domain/wanted-item/__builders__/wanted-item.builder";

const ACCOUNT_ID = 1;
const OTHER_ACCOUNT_ID = 2;
const ITEM_NAME = "AWP | Asiimov (Field-Tested)";
const MAX_VALUE_CENTS = 19400;
const WRITE_FAILURE = "database is locked";

const asiimov = (accountId = ACCOUNT_ID) =>
    buildWantedItem({ accountId, name: ITEM_NAME, maxFor: maxForPercentage("-3") });

const editedAsiimov = () => {
    const wantedItem = asiimov();
    wantedItem.edit({ maxFor: maxForValue(MAX_VALUE_CENTS) });
    return wantedItem;
};

const findAsiimov = (accountId = ACCOUNT_ID) =>
    container.get(WANTED_ITEM_CACHE).findByName(new AccountId(accountId), new MarketHashName(ITEM_NAME));

const removeAsiimov = () =>
    container.get(WANTED_ITEM_CACHE).removeByName(new AccountId(ACCOUNT_ID), new MarketHashName(ITEM_NAME));

let container: Container;

describe("WantedItemRepositoryCached", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should serve the wanted items stored before it loaded", async () => {
        await container.get(WANTED_ITEM_PERSISTED_REPO).save(asiimov());
        await container.get(WANTED_ITEM_CACHE).load();

        const wantedItem = await findAsiimov();

        expect(wantedItem?.toPrimitives()).toEqual(asiimov().toPrimitives());
    });

    it("Should find a wanted item without reading the database", async () => {
        await container.get(WANTED_ITEM_CACHE).save(asiimov());
        const findSpy = jest.spyOn(container.get(WANTED_ITEM_PERSISTED_REPO), "findByName");
        const findAllSpy = jest.spyOn(container.get(WANTED_ITEM_PERSISTED_REPO), "findAll");

        await findAsiimov();

        expect([findSpy, findAllSpy].map((spy) => spy.mock.calls.length)).toEqual([0, 0]);
    });

    it("Should list the wanted items of every account from memory", async () => {
        await container.get(WANTED_ITEM_CACHE).save(asiimov());
        await container.get(WANTED_ITEM_CACHE).save(asiimov(OTHER_ACCOUNT_ID));
        const findAllSpy = jest.spyOn(container.get(WANTED_ITEM_PERSISTED_REPO), "findAll");

        const wantedItems = await container.get(WANTED_ITEM_CACHE).findAll();

        expect({ read: findAllSpy.mock.calls.length, items: wantedItems.map((item) => item.toPrimitives()) }).toEqual({
            read: 0,
            items: [asiimov().toPrimitives(), asiimov(OTHER_ACCOUNT_ID).toPrimitives()],
        });
    });

    it("Should not find the wanted item of another account", async () => {
        await container.get(WANTED_ITEM_CACHE).save(asiimov());

        const wantedItem = await findAsiimov(OTHER_ACCOUNT_ID);

        expect(wantedItem).toBeUndefined();
    });

    it("Should write a saved wanted item to the database", async () => {
        await container.get(WANTED_ITEM_CACHE).save(asiimov());

        const stored = await container.get(WANTED_ITEM_PERSISTED_REPO).findAll();

        expect(stored.map((wantedItem) => wantedItem.toPrimitives())).toEqual([asiimov().toPrimitives()]);
    });

    it("Should keep the cached wanted item when writing it to the database fails", async () => {
        await container.get(WANTED_ITEM_CACHE).save(asiimov());
        jest.spyOn(container.get(WANTED_ITEM_PERSISTED_REPO), "save").mockRejectedValue(new Error(WRITE_FAILURE));
        await container
            .get(WANTED_ITEM_CACHE)
            .save(editedAsiimov())
            .catch(() => undefined);

        const wantedItem = await findAsiimov();

        expect(wantedItem?.getMaxFor()).toEqual(maxForPercentage("-3"));
    });

    it("Should fail the save when writing to the database fails", async () => {
        jest.spyOn(container.get(WANTED_ITEM_PERSISTED_REPO), "save").mockRejectedValue(new Error(WRITE_FAILURE));

        const saving = container.get(WANTED_ITEM_CACHE).save(asiimov());

        expect(saving).rejects.toThrow(WRITE_FAILURE);
    });

    it("Should forget a removed wanted item", async () => {
        await container.get(WANTED_ITEM_CACHE).save(asiimov());
        await removeAsiimov();

        const wantedItem = await findAsiimov();

        expect(wantedItem).toBeUndefined();
    });

    it("Should keep the wanted item when removing it from the database fails", async () => {
        await container.get(WANTED_ITEM_CACHE).save(asiimov());
        jest.spyOn(container.get(WANTED_ITEM_PERSISTED_REPO), "removeByName").mockRejectedValue(
            new Error(WRITE_FAILURE),
        );
        await removeAsiimov().catch(() => undefined);

        const wantedItem = await findAsiimov();

        expect(wantedItem).toBeDefined();
    });

    it("Should not change the cached wanted item when a found one changes without being saved", async () => {
        await container.get(WANTED_ITEM_CACHE).save(asiimov());
        (await findAsiimov())?.disable();

        const wantedItem = await findAsiimov();

        expect(wantedItem?.isEnabled()).toBe(true);
    });
});
