import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { COMMAND_BUS, EVENT_BUS, HTTP_SERVER } from "@/packages/external/di/packages.identifiers";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { UNKNOWN_MAX_CURRENCY } from "@/contexts/trading/bidding/infrastructure/docs/currency.error-examples";
import { AddWantedItemCommand } from "@/contexts/trading/bidding/application/add-wanted-item/add-wanted-item.command";
import { UserCurrency } from "@/contexts/trading/bidding/application/user-currency";
import { MaxForType } from "@/contexts/trading/bidding/domain/wanted-item/max-for/max-for";
import {
    EVALUATE_ITEM_HANDLER,
    WANTED_ITEM_REPOSITORY,
} from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { ItemApprovedInAuctionEvent } from "@/contexts/trading/bidding/application/evaluate-item/item-approved-in-auction.event";
import { evaluateItemCommand } from "@/contexts/trading/bidding/application/evaluate-item/__mocks__/evaluate-item.command.mock";
import { AccountId } from "@/contexts/shared-kernel/domain/account-id";
import { MarketHashName } from "@/contexts/shared-kernel/domain/market-hash-name";
import { WearName } from "@/contexts/shared-kernel/domain/wear-name";
import {
    maxForPercentage,
    maxForValue,
} from "@/contexts/trading/bidding/domain/wanted-item/__builders__/max-for.builder";
import { itemsPath, startWantedItemsApi } from "./__builders__/wanted-items-api.builder";

const ACCOUNT_ID = 1;
const ITEM_NAME = "AWP | Asiimov (Field-Tested)";
const POST = "POST";
const MALFORMED_JSON = "{ not json";
const MINUS_THREE_PERCENT = { type: "percentage", value: "-3" };
const MAX_VALUE = { type: "value", value: 19400 };
const TEN_DOLLARS = { type: MaxForType.VALUE, value: 1000, currency: UserCurrency.USD } as const;
const asiimov = { name: ITEM_NAME, maxFor: MINUS_THREE_PERCENT };

const TOO_LONG_NAME = "A".repeat(MarketHashName.MAX_LENGTH + 1);
const DOMAIN_ERROR_CODE = "DOMAIN_ERROR";
const WEAR_CRITERION = "IsWear";

let container: Container;

describe("AddWantedItemHttpController", () => {
    beforeEach(() => {
        container = testContainer();
    });

    afterEach(async () => {
        await container.get(HTTP_SERVER).close();
    });

    it("Should answer ok when the item is added", async () => {
        const api = await startWantedItemsApi(container);

        const response = await api.send(POST, itemsPath(ACCOUNT_ID), asiimov);

        expect(response).toEqual({ status: HttpStatus.OK, body: "" });
    });

    it("Should add the item to the account of the path", async () => {
        const api = await startWantedItemsApi(container);

        await api.send(POST, itemsPath(ACCOUNT_ID), asiimov);

        const wantedItem = await container
            .get(WANTED_ITEM_REPOSITORY)
            .findByName(new AccountId(ACCOUNT_ID), new MarketHashName(ITEM_NAME));
        expect(wantedItem?.getName()).toBe(ITEM_NAME);
    });

    it.each([
        ["a max percentage", MINUS_THREE_PERCENT, maxForPercentage("-3")],
        ["a max value", MAX_VALUE, maxForValue(19400)],
    ])("Should add the item with %s", async (_kind, maxFor, expected) => {
        const api = await startWantedItemsApi(container);

        await api.send(POST, itemsPath(ACCOUNT_ID), { ...asiimov, maxFor });

        const wantedItem = await container
            .get(WANTED_ITEM_REPOSITORY)
            .findByName(new AccountId(ACCOUNT_ID), new MarketHashName(ITEM_NAME));
        expect(wantedItem?.getMaxFor()).toEqual(expected);
    });

    it.each([[0], [-1]])("Should answer unprocessable entity for a max value of %p", async (value) => {
        const api = await startWantedItemsApi(container);

        const response = await api.send(POST, itemsPath(ACCOUNT_ID), { ...asiimov, maxFor: { ...MAX_VALUE, value } });

        expect(response.status).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
    });

    it.each([["-3"], [{ type: "discount", value: "-3" }], [{ type: "value", value: 194.5 }], [{ type: "percentage" }]])(
        "Should answer bad request when the max for is %p",
        async (maxFor) => {
            const api = await startWantedItemsApi(container);

            const response = await api.send(POST, itemsPath(ACCOUNT_ID), { ...asiimov, maxFor });

            expect(response.status).toBe(HttpStatus.BAD_REQUEST);
        },
    );

    it("Should get a matching item approved even when a wear is sent with the wanted item", async () => {
        const { itemName, aboveRecommendedPercentage } = evaluateItemCommand();
        const wear = [{ type: WEAR_CRITERION, value: WearName.FIELD_TESTED }];
        const maxFor = { type: MaxForType.PERCENTAGE, value: aboveRecommendedPercentage };
        const api = await startWantedItemsApi(container);
        await api.send(POST, itemsPath(ACCOUNT_ID), { name: itemName, maxFor, criteria: wear });
        const publishSpy = jest.spyOn(container.get(EVENT_BUS), "publish");

        await container.get(EVALUATE_ITEM_HANDLER).handle(evaluateItemCommand());

        expect(publishSpy).toHaveBeenCalledWith([expect.any(ItemApprovedInAuctionEvent)]);
    });

    it("Should answer conflict when the account already wants the item", async () => {
        const api = await startWantedItemsApi(container);
        await api.send(POST, itemsPath(ACCOUNT_ID), asiimov);

        const response = await api.send(POST, itemsPath(ACCOUNT_ID), asiimov);

        expect(response.status).toBe(HttpStatus.CONFLICT);
    });

    it("Should answer unprocessable entity for an invalid max for", async () => {
        const api = await startWantedItemsApi(container);

        const response = await api.send(POST, itemsPath(ACCOUNT_ID), {
            ...asiimov,
            maxFor: { type: "percentage", value: "a lot" },
        });

        expect(response.status).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
    });

    it("Should answer unprocessable entity for a name too long to be a market hash name", async () => {
        const api = await startWantedItemsApi(container);

        const response = await api.send(POST, itemsPath(ACCOUNT_ID), { ...asiimov, name: TOO_LONG_NAME });

        expect(response.status).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
        expect(JSON.parse(response.body)).toEqual({
            code: DOMAIN_ERROR_CODE,
            message: `The market hash name "${TOO_LONG_NAME}" must have at most ${MarketHashName.MAX_LENGTH} characters`,
        });
    });

    it("Should answer bad request when the name is missing", async () => {
        const api = await startWantedItemsApi(container);

        const response = await api.send(POST, itemsPath(ACCOUNT_ID), { maxFor: MINUS_THREE_PERCENT });

        expect(response.status).toBe(HttpStatus.BAD_REQUEST);
    });

    it("Should answer bad request when the account id is not a number", async () => {
        const api = await startWantedItemsApi(container);

        const response = await api.send(POST, itemsPath("john"), asiimov);

        expect(response.status).toBe(HttpStatus.BAD_REQUEST);
    });

    it.each(["0x1", "1e0", " 1", "+1", "1.0"])(
        "Should answer bad request when the account id %p is not written as plain digits",
        async (accountId) => {
            const api = await startWantedItemsApi(container);

            const response = await api.send(POST, itemsPath(accountId), asiimov);

            expect(response.status).toBe(HttpStatus.BAD_REQUEST);
        },
    );

    it("Should answer bad request when the body is not json", async () => {
        const api = await startWantedItemsApi(container);

        const response = await api.sendRaw(POST, itemsPath(ACCOUNT_ID), MALFORMED_JSON);

        expect(response).toEqual({
            status: HttpStatus.BAD_REQUEST,
            body: JSON.stringify({ code: "MALFORMED_BODY", message: "The request body is not valid JSON" }),
        });
    });

    it("Should answer bad request when the body is missing", async () => {
        const api = await startWantedItemsApi(container);

        const response = await api.send(POST, itemsPath(ACCOUNT_ID));

        expect(response.status).toBe(HttpStatus.BAD_REQUEST);
    });

    it("Should name the failing fields of a bad request", async () => {
        const api = await startWantedItemsApi(container);

        const response = await api.send(POST, itemsPath("john"), { maxFor: MINUS_THREE_PERCENT });

        expect(JSON.parse(response.body).fields.map(({ path }: { path: string }) => path)).toEqual([
            "accountId",
            "name",
        ]);
    });

    describe("Currency", () => {
        it("Should dispatch the max value with its currency", async () => {
            const dispatchSpy = jest.spyOn(container.get(COMMAND_BUS), "dispatch").mockResolvedValue();
            const api = await startWantedItemsApi(container);

            await api.send(POST, itemsPath(ACCOUNT_ID), { ...asiimov, maxFor: TEN_DOLLARS });

            expect(dispatchSpy).toHaveBeenCalledWith(
                new AddWantedItemCommand({
                    accountId: ACCOUNT_ID,
                    itemName: ITEM_NAME,
                    maxFor: TEN_DOLLARS,
                }),
            );
        });

        it("Should answer bad request for a currency the bot doesn't take", async () => {
            const api = await startWantedItemsApi(container);

            const response = await api.send(POST, itemsPath(ACCOUNT_ID), {
                ...asiimov,
                maxFor: { ...TEN_DOLLARS, currency: "BRL" },
            });

            expect({ ...response, body: JSON.parse(response.body) }).toEqual({
                status: HttpStatus.BAD_REQUEST,
                body: UNKNOWN_MAX_CURRENCY.value,
            });
        });
    });
});
