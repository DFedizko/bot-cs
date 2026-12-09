import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import {
    WANTED_ITEM_DAO,
    WANTED_ITEM_PERSISTED_REPO,
} from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { MaxForType } from "@/contexts/trading/bidding/domain/wanted-item/max-for/max-for";
import { CLOCK } from "@/packages/external/di/packages.identifiers";
import { ClockFakeAdapter } from "@/packages/external/clock/clock.fake-adapter";
import { AccountId } from "@/contexts/shared-kernel/domain/account-id";
import { MarketHashName } from "@/contexts/shared-kernel/domain/market-hash-name";
import {
    maxForPercentage,
    maxForValue,
} from "@/contexts/trading/bidding/domain/wanted-item/__builders__/max-for.builder";
import {
    ADDED_AT,
    buildWantedItem,
} from "@/contexts/trading/bidding/domain/wanted-item/__builders__/wanted-item.builder";

const ACCOUNT_ID = 1;
const OTHER_ACCOUNT_ID = 2;
const ITEM_NAME = "AWP | Asiimov (Field-Tested)";
const OTHER_ITEM_NAME = "AK-47 | Redline (Field-Tested)";
const MAX_VALUE_CENTS = 19400;
const UPDATED_AT = Date.parse("2026-12-09T10:00:00.000Z");

const asiimov = (accountId: number, maxFor = maxForPercentage("-3"), name = ITEM_NAME) =>
    buildWantedItem({ accountId, name, maxFor });

const findAsiimov = (accountId = ACCOUNT_ID) =>
    container.get(WANTED_ITEM_PERSISTED_REPO).findByName(new AccountId(accountId), new MarketHashName(ITEM_NAME));

let container: Container;

describe("PersistedWantedItemRepository", () => {
    beforeEach(() => {
        container = testContainer();
        container.rebind(CLOCK).toConstantValue(new ClockFakeAdapter(UPDATED_AT));
    });

    it("Should save and find a wanted item by account and name", async () => {
        await container.get(WANTED_ITEM_PERSISTED_REPO).save(asiimov(ACCOUNT_ID));

        const wantedItem = await findAsiimov();

        expect(wantedItem?.toPrimitives()).toEqual(asiimov(ACCOUNT_ID).toPrimitives());
    });

    it("Should not find the wanted item of another account", async () => {
        await container.get(WANTED_ITEM_PERSISTED_REPO).save(asiimov(ACCOUNT_ID));

        const wantedItem = await findAsiimov(OTHER_ACCOUNT_ID);

        expect(wantedItem).toBeUndefined();
    });

    it("Should keep the same item of each account apart", async () => {
        const repository = container.get(WANTED_ITEM_PERSISTED_REPO);
        await repository.save(asiimov(ACCOUNT_ID, maxForPercentage("-3")));
        await repository.save(asiimov(OTHER_ACCOUNT_ID, maxForPercentage("5")));

        const wantedItem = await findAsiimov();

        expect(wantedItem?.getMaxFor()).toEqual(maxForPercentage("-3"));
    });

    it("Should replace the saved wanted item when it is saved again", async () => {
        const repository = container.get(WANTED_ITEM_PERSISTED_REPO);
        await repository.save(asiimov(ACCOUNT_ID));
        const edited = asiimov(ACCOUNT_ID);
        edited.edit({ maxFor: maxForValue(MAX_VALUE_CENTS) });

        await repository.save(edited);

        expect((await repository.findAll()).map((wantedItem) => wantedItem.getMaxFor())).toEqual([
            maxForValue(MAX_VALUE_CENTS),
        ]);
    });

    it("Should remove only the wanted item of the given account", async () => {
        const repository = container.get(WANTED_ITEM_PERSISTED_REPO);
        await repository.save(asiimov(ACCOUNT_ID));
        await repository.save(asiimov(OTHER_ACCOUNT_ID));

        await repository.removeByName(new AccountId(ACCOUNT_ID), new MarketHashName(ITEM_NAME));

        expect((await repository.findAll()).map((wantedItem) => wantedItem.getAccountId())).toEqual([OTHER_ACCOUNT_ID]);
    });

    it("Should find every wanted item of every account", async () => {
        const repository = container.get(WANTED_ITEM_PERSISTED_REPO);
        await repository.save(asiimov(ACCOUNT_ID));
        await repository.save(asiimov(OTHER_ACCOUNT_ID, maxForValue(MAX_VALUE_CENTS), OTHER_ITEM_NAME));

        const wantedItems = await repository.findAll();

        expect(wantedItems.map((wantedItem) => wantedItem.getName())).toEqual([ITEM_NAME, OTHER_ITEM_NAME]);
    });

    it("Should save a wanted item as a row stamped with the time it was saved", async () => {
        const upsertSpy = jest.spyOn(container.get(WANTED_ITEM_DAO), "upsert");
        const disabled = asiimov(ACCOUNT_ID);
        disabled.disable();

        await container.get(WANTED_ITEM_PERSISTED_REPO).save(disabled);

        expect(upsertSpy).toHaveBeenCalledWith({
            accountId: ACCOUNT_ID,
            marketHashName: ITEM_NAME,
            maxForType: MaxForType.PERCENTAGE,
            maxForPercentage: "-3",
            maxForValueCents: null,
            enabled: false,
            addedAt: ADDED_AT,
            updatedAt: UPDATED_AT,
        });
    });

    it("Should remove a wanted item through the DAO by its account and name", async () => {
        const deleteSpy = jest.spyOn(container.get(WANTED_ITEM_DAO), "delete");

        await container
            .get(WANTED_ITEM_PERSISTED_REPO)
            .removeByName(new AccountId(ACCOUNT_ID), new MarketHashName(ITEM_NAME));

        expect(deleteSpy).toHaveBeenCalledWith(ACCOUNT_ID, ITEM_NAME);
    });
});
