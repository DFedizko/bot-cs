import type { Container } from "inversify";
import { Bootstrap } from "@/composition-root/bootstrap";
import { evaluateItemCommand } from "@/contexts/trading/bidding/application/evaluate-item/__mocks__/evaluate-item.command.mock";
import { Account } from "@/contexts/trading/bidding/domain/account/account";
import { maxForPercentage } from "@/contexts/trading/bidding/domain/wanted-item/__builders__/max-for.builder";
import { buildWantedItem } from "@/contexts/trading/bidding/domain/wanted-item/__builders__/wanted-item.builder";
import {
    ACCOUNT_REPOSITORY,
    AUCTION_GATEWAY,
    WANTED_ITEM_REPOSITORY,
} from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { newItem } from "@/contexts/trading/bidding/infrastructure/controllers/__mocks__/new-item.mock";
import { CSG_WS_CLIENT } from "@/contexts/trading/shared/external/di/trading-shared.identifiers";
import { realSignInContainer } from "@/packages/external/auth/__builders__/auth-browser.builder";
import { COMMAND_DISPATCHER, HTTP_SERVER } from "@/packages/external/di/packages.identifiers";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";

const BIDDER_NAME = "John Doe";
const BIDDER_BALANCE = 10_000;
const MAX_FOR = "0";
const NEW_ITEM_EVENT = "new_item";
const [AUCTION_ITEM] = newItem;

let container: Container;

const wantAuctionItem = async (): Promise<void> => {
    const { accountId, itemName } = evaluateItemCommand();
    const account = Account.sync({ id: accountId, name: BIDDER_NAME, totalAmount: BIDDER_BALANCE });
    const maxFor = maxForPercentage(MAX_FOR);
    await container.get(ACCOUNT_REPOSITORY).save(account);
    await container.get(WANTED_ITEM_REPOSITORY).save(buildWantedItem({ accountId, name: itemName, maxFor }));
};

const statusOf = async (path: string): Promise<number> =>
    (await fetch(`http://localhost:${container.get(HTTP_SERVER).port()}${path}`)).status;

describe("Bootstrap with no one signed in", () => {
    beforeEach(() => {
        container = realSignInContainer();
    });

    afterEach(async () => {
        await container.get(HTTP_SERVER).close();
    });

    it("Should bid on a wanted item", async () => {
        const listen = jest.spyOn(await container.getAsync(CSG_WS_CLIENT), "on");
        const dispatch = jest.spyOn(await container.getAsync(COMMAND_DISPATCHER), "dispatch");
        const placeBid = jest.spyOn(await container.getAsync(AUCTION_GATEWAY), "placeBid");
        await new Bootstrap(container).run();
        await wantAuctionItem();
        const [, receive] = listen.mock.calls.find(([event]) => event === NEW_ITEM_EVENT)!;

        receive([AUCTION_ITEM!]);
        await Promise.all(dispatch.mock.results.map(({ value }) => value));

        expect(placeBid).toHaveBeenCalledTimes(1);
    });

    it("Should report that it is ready and keep its data closed", async () => {
        await new Bootstrap(container).run();

        const statuses = await Promise.all(["/health", "/auth/session"].map(statusOf));

        expect(statuses).toEqual([HttpStatus.OK, HttpStatus.UNAUTHORIZED]);
    });
});
