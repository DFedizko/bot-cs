import type { Container } from "inversify";
import { logged } from "@/__builders__/logged.builder";
import { testContainer } from "@/__builders__/test-container.builder";
import { AccountId } from "@/contexts/shared-kernel/domain/account-id";
import { EvaluateItemCommand } from "@/contexts/trading/bidding/application/evaluate-item/evaluate-item.command";
import { BiddingPause } from "@/contexts/trading/bidding/domain/bidding-pause/bidding-pause";
import { maxForPercentage } from "@/contexts/trading/bidding/domain/wanted-item/__builders__/max-for.builder";
import { buildWantedItem } from "@/contexts/trading/bidding/domain/wanted-item/__builders__/wanted-item.builder";
import {
    BIDDING_PAUSE_REPOSITORY,
    EVALUATE_ITEM_HANDLER,
    EVALUATION_NEWS,
    EVALUATION_TALLY,
    WANTED_ITEM_REPOSITORY,
} from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { EVENT_BUS } from "@/packages/external/di/packages.identifiers";
import { evaluateItemCommand } from "./__mocks__/evaluate-item.command.mock";

const { accountId: PAUSED_ACCOUNT, itemName: ITEM_NAME } = evaluateItemCommand();
const OTHER_ACCOUNT = PAUSED_ACCOUNT + 1;
const PAUSED_AT = 1_740_000_000_000;

const wants = (accountId: number) =>
    container
        .get(WANTED_ITEM_REPOSITORY)
        .save(buildWantedItem({ accountId, name: ITEM_NAME, maxFor: maxForPercentage("-4.05") }));
const pause = (state = BiddingPause.startedAt(PAUSED_AT)) =>
    container.get(BIDDING_PAUSE_REPOSITORY).save(new AccountId(PAUSED_ACCOUNT), state);

let container: Container;

describe("EvaluateItemCommandHandler while bidding is paused", () => {
    beforeEach(async () => {
        container = testContainer();
        await Promise.all([PAUSED_ACCOUNT, OTHER_ACCOUNT].map(wants));
        await pause();
    });

    it.each([
        ["in auction", true],
        ["off auction", false],
    ])("Should approve no wanted item %s", async (_, inAuction) => {
        const publishSpy = jest.spyOn(container.get(EVENT_BUS), "publish");

        await container.get(EVALUATE_ITEM_HANDLER).handle(evaluateItemCommand(inAuction));

        expect(publishSpy).not.toHaveBeenCalled();
    });

    it("Should not look at the item, tell it as checked or log it, only count it", async () => {
        const findSpy = jest.spyOn(container.get(WANTED_ITEM_REPOSITORY), "findByName");
        const news = container.get(EVALUATION_NEWS);
        const newsSpies = [jest.spyOn(news, "unwanted"), jest.spyOn(news, "judged")];
        const recordSpy = jest.spyOn(container.get(EVALUATION_TALLY), "record");

        await container.get(EVALUATE_ITEM_HANDLER).handle(evaluateItemCommand());

        expect([findSpy, ...newsSpies].map((spy) => spy.mock.calls.length)).toEqual([0, 0, 0]);
        expect([recordSpy.mock.calls, logged(container).entries]).toEqual([[["paused"]], []]);
    });

    it("Should still approve the item for another account", async () => {
        const publishSpy = jest.spyOn(container.get(EVENT_BUS), "publish");

        await container
            .get(EVALUATE_ITEM_HANDLER)
            .handle(new EvaluateItemCommand({ ...evaluateItemCommand(), accountId: OTHER_ACCOUNT }));

        expect(publishSpy).toHaveBeenCalledTimes(1);
    });

    it("Should approve the next item once it is resumed", async () => {
        await pause(BiddingPause.none());
        const publishSpy = jest.spyOn(container.get(EVENT_BUS), "publish");

        await container.get(EVALUATE_ITEM_HANDLER).handle(evaluateItemCommand());

        expect(publishSpy).toHaveBeenCalledTimes(1);
    });
});
