import { buildWantedItem } from "@/contexts/trading/bidding/domain/wanted-item/__builders__/wanted-item.builder";
import type { Container } from "inversify";
import { maxForPercentage } from "@/contexts/trading/bidding/domain/wanted-item/__builders__/max-for.builder";
import { evaluateItemCommand } from "./__mocks__/evaluate-item.command.mock";
import { WantedItem } from "@/contexts/trading/bidding/domain/wanted-item/wanted-item";
import { ItemApprovedOffAuctionEvent } from "@/contexts/trading/bidding/application/evaluate-item/item-approved-off-auction.event";
import { ItemApprovedInAuctionEvent } from "@/contexts/trading/bidding/application/evaluate-item/item-approved-in-auction.event";
import { MarketHashName } from "@/contexts/shared-kernel/domain/market-hash-name";
import { AccountId } from "@/contexts/shared-kernel/domain/account-id";
import { testContainer } from "@/__builders__/test-container.builder";
import { EVENT_BUS } from "@/packages/external/di/packages.identifiers";
import { logged } from "@/__builders__/logged.builder";
import { BIDDING_LOG_EVENTS } from "@/contexts/trading/bidding/application/bidding.log-events";
import { DATABASE } from "@/packages/external/database/database.identifiers";
import {
    AUCTION_JOURNAL,
    EVALUATE_ITEM_HANDLER,
    EVALUATION_TALLY,
    WANTED_ITEM_REPOSITORY,
} from "@/contexts/trading/bidding/external/di/bidding.identifiers";

const ACCOUNT_ID = evaluateItemCommand().accountId;
const OTHER_ACCOUNT_ID = ACCOUNT_ID + 1;
const ITEM_NAME = evaluateItemCommand().itemName;
const APPROVED_MAX_PRICE = 3647;
const REJECTION = "AboveRecommendedPercentage(-4.06%)";

const disabledCyberSecurity = (accountId: number) => {
    const wantedItem = buildWantedItem({ accountId, name: ITEM_NAME, maxFor: maxForPercentage("-4.05") });
    wantedItem.disable();
    return wantedItem;
};

const saveWanted = (container: Container, maxFor: string) =>
    container
        .get(WANTED_ITEM_REPOSITORY)
        .save(buildWantedItem({ accountId: ACCOUNT_ID, name: ITEM_NAME, maxFor: maxForPercentage(maxFor) }));

let container: Container;

describe("EvaluateItemCommandHandler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should evaluate an item without touching the database", async () => {
        await container
            .get(WANTED_ITEM_REPOSITORY)
            .save(buildWantedItem({ accountId: ACCOUNT_ID, name: ITEM_NAME, maxFor: maxForPercentage("-4.05") }));
        const client = container.get(DATABASE).$client;
        const databaseSpies = [jest.spyOn(client, "prepare"), jest.spyOn(client, "query"), jest.spyOn(client, "run")];

        await container.get(EVALUATE_ITEM_HANDLER).handle(evaluateItemCommand());

        expect(databaseSpies.map((spy) => spy.mock.calls.length)).toEqual([0, 0, 0]);
    });

    it("Should evaluate and approve a item in auction within its max for", async () => {
        const wantedItemRepo = container.get(WANTED_ITEM_REPOSITORY);
        await wantedItemRepo.save(
            buildWantedItem({
                accountId: ACCOUNT_ID,
                name: "M4A4 | Cyber Security (Field-Tested)",
                maxFor: maxForPercentage("-4.05"),
            }),
        );
        const wantedItemRepoSpy = jest.spyOn(wantedItemRepo, "findByName");
        const publishSpy = jest.spyOn(container.get(EVENT_BUS), "publish");
        const command = evaluateItemCommand();

        await container.get(EVALUATE_ITEM_HANDLER).handle(command);

        const [[event]] = publishSpy.mock.calls[0] as [[ItemApprovedInAuctionEvent]];
        expect(wantedItemRepoSpy).toHaveBeenCalledWith(
            new AccountId(ACCOUNT_ID),
            new MarketHashName("M4A4 | Cyber Security (Field-Tested)"),
        );
        expect(publishSpy).toHaveBeenCalledTimes(1);
        expect(event.payload.auctionId).toBe(288767047);
        expect(event.payload.accountId).toBe(command.accountId);
        expect(event.name).toBe(ItemApprovedInAuctionEvent.EVENT_NAME);
        expect(event.payload.value).toBe(command.price);
        expect(event.payload.maxPrice).toBe(3647);
        expect(event.payload.endsAt).toBe(command.endsAt);
    });
    it("Should evaluate and approve a item out of the auction within its max for", async () => {
        const wantedItemRepo = container.get(WANTED_ITEM_REPOSITORY);
        await wantedItemRepo.save(
            buildWantedItem({
                accountId: ACCOUNT_ID,
                name: "M4A4 | Cyber Security (Field-Tested)",
                maxFor: maxForPercentage("-4.05"),
            }),
        );
        const wantedItemRepoSpy = jest.spyOn(wantedItemRepo, "findByName");
        const publishSpy = jest.spyOn(container.get(EVENT_BUS), "publish");
        const command = evaluateItemCommand(false);

        await container.get(EVALUATE_ITEM_HANDLER).handle(command);

        const [[event]] = publishSpy.mock.calls[0] as [[ItemApprovedOffAuctionEvent]];
        expect(wantedItemRepoSpy).toHaveBeenCalledWith(
            new AccountId(ACCOUNT_ID),
            new MarketHashName("M4A4 | Cyber Security (Field-Tested)"),
        );
        expect(publishSpy).toHaveBeenCalledTimes(1);
        expect(event.name).toBe(ItemApprovedOffAuctionEvent.EVENT_NAME);
        expect(event.payload.itemId).toBe(288767047);
        expect(event.payload.accountId).toBe(command.accountId);
        expect(event.payload.value).toBe(command.price);
    });
    it("Should evaluate and reject a item above its max for", async () => {
        const wantedItemRepo = container.get(WANTED_ITEM_REPOSITORY);
        await wantedItemRepo.save(
            buildWantedItem({
                accountId: ACCOUNT_ID,
                name: "M4A4 | Cyber Security (Field-Tested)",
                maxFor: maxForPercentage("-4.06"),
            }),
        );
        const wantedItemRepoSpy = jest.spyOn(wantedItemRepo, "findByName");
        const publishSpy = jest.spyOn(container.get(EVENT_BUS), "publish");

        await container.get(EVALUATE_ITEM_HANDLER).handle(evaluateItemCommand());

        expect(wantedItemRepoSpy).toHaveBeenCalledWith(
            new AccountId(ACCOUNT_ID),
            new MarketHashName("M4A4 | Cyber Security (Field-Tested)"),
        );
        expect(publishSpy).not.toHaveBeenCalled();
    });
    it("Should ignore the same item wanted by another account", async () => {
        await container.get(WANTED_ITEM_REPOSITORY).save(
            buildWantedItem({
                accountId: OTHER_ACCOUNT_ID,
                name: "M4A4 | Cyber Security (Field-Tested)",
                maxFor: maxForPercentage("-4.05"),
            }),
        );
        const publishSpy = jest.spyOn(container.get(EVENT_BUS), "publish");

        await container.get(EVALUATE_ITEM_HANDLER).handle(evaluateItemCommand());

        expect(publishSpy).not.toHaveBeenCalled();
    });
    describe("Logging the verdict", () => {
        it("Should log an approved item at info with its prices", async () => {
            await saveWanted(container, "-4.05");

            await container.get(EVALUATE_ITEM_HANDLER).handle(evaluateItemCommand());

            expect(logged(container).entriesOf(BIDDING_LOG_EVENTS.ITEM_APPROVED)).toEqual([
                {
                    level: "info",
                    event: BIDDING_LOG_EVENTS.ITEM_APPROVED,
                    fields: {
                        itemName: ITEM_NAME,
                        price: evaluateItemCommand().price,
                        referencePrice: evaluateItemCommand().referencePrice,
                        aboveRecommendedPercentage: evaluateItemCommand().aboveRecommendedPercentage,
                        maxPrice: APPROVED_MAX_PRICE,
                        inAuction: true,
                    },
                },
            ]);
        });

        it("Should log a rejected item at debug with its failures", async () => {
            await saveWanted(container, "-4.06");

            await container.get(EVALUATE_ITEM_HANDLER).handle(evaluateItemCommand());

            expect(logged(container).entriesOf(BIDDING_LOG_EVENTS.ITEM_REJECTED)[0]).toMatchObject({
                level: "debug",
                fields: { itemName: ITEM_NAME, failures: [REJECTION] },
            });
        });

        it("Should count each verdict for the summary", async () => {
            await saveWanted(container, "-4.06");
            const recordSpy = jest.spyOn(container.get(EVALUATION_TALLY), "record");

            await container.get(EVALUATE_ITEM_HANDLER).handle(evaluateItemCommand());

            expect(recordSpy).toHaveBeenCalledWith("rejected", [REJECTION]);
        });

        it("Should count an item no account wants", async () => {
            const recordSpy = jest.spyOn(container.get(EVALUATION_TALLY), "record");

            await container.get(EVALUATE_ITEM_HANDLER).handle(evaluateItemCommand());

            expect(recordSpy).toHaveBeenCalledWith("unwanted");
        });

        it("Should open the journal of an approved auction", async () => {
            await saveWanted(container, "-4.05");
            const approvedSpy = jest.spyOn(container.get(AUCTION_JOURNAL), "approved");

            await container.get(EVALUATE_ITEM_HANDLER).handle(evaluateItemCommand());

            expect(approvedSpy).toHaveBeenCalledWith({
                auctionId: evaluateItemCommand().itemId,
                accountId: ACCOUNT_ID,
                itemName: ITEM_NAME,
                maxBid: APPROVED_MAX_PRICE,
            });
        });
    });
    describe("With a disabled wanted item", () => {
        it("Should skip it without publishing any event", async () => {
            await container.get(WANTED_ITEM_REPOSITORY).save(disabledCyberSecurity(ACCOUNT_ID));
            const publishSpy = jest.spyOn(container.get(EVENT_BUS), "publish");

            await container.get(EVALUATE_ITEM_HANDLER).handle(evaluateItemCommand());

            expect(publishSpy).not.toHaveBeenCalled();
        });
        it("Should log the skip at debug level", async () => {
            await container.get(WANTED_ITEM_REPOSITORY).save(disabledCyberSecurity(ACCOUNT_ID));

            await container.get(EVALUATE_ITEM_HANDLER).handle(evaluateItemCommand());

            expect(logged(container).entriesOf(BIDDING_LOG_EVENTS.ITEM_SKIPPED)).toEqual([
                {
                    level: "debug",
                    event: BIDDING_LOG_EVENTS.ITEM_SKIPPED,
                    fields: { itemName: ITEM_NAME, failures: [WantedItem.DISABLED_FAILURE] },
                },
            ]);
        });
        it("Should still approve the same item wanted by another account", async () => {
            const repository = container.get(WANTED_ITEM_REPOSITORY);
            await repository.save(disabledCyberSecurity(OTHER_ACCOUNT_ID));
            await repository.save(
                buildWantedItem({ accountId: ACCOUNT_ID, name: ITEM_NAME, maxFor: maxForPercentage("-4.05") }),
            );
            const publishSpy = jest.spyOn(container.get(EVENT_BUS), "publish");

            await container.get(EVALUATE_ITEM_HANDLER).handle(evaluateItemCommand());

            expect(publishSpy).toHaveBeenCalledWith([expect.any(ItemApprovedInAuctionEvent)]);
        });
    });
});
