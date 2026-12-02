import type { CancelDeposit } from "@/contexts/trading/deposit/infrastructure/http/csgoempire/cancel-deposit";
import type { CreateDeposit } from "@/contexts/trading/deposit/infrastructure/http/csgoempire/create-deposit";
import type { GetActiveTrades } from "@/contexts/trading/deposit/infrastructure/http/csgoempire/get-active-trades";
import type { GetDepositStatus } from "@/contexts/trading/deposit/infrastructure/http/csgoempire/get-deposit-status";
import type { GetInventory } from "@/contexts/trading/deposit/infrastructure/http/csgoempire/get-inventory";
import type { GetTrade } from "@/contexts/trading/deposit/infrastructure/http/csgoempire/get-trade";
import type { MarkDepositSent } from "@/contexts/trading/deposit/infrastructure/http/csgoempire/mark-deposit-sent";
import type { SellDepositNow } from "@/contexts/trading/deposit/infrastructure/http/csgoempire/sell-deposit-now";
import type { UpdateDepositPrice } from "@/contexts/trading/deposit/infrastructure/http/csgoempire/update-deposit-price";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { CsgDepositHttpFakeAdapter } from "./csg-deposit.http.fake-adapter";
import { activeDeposit, DEPOSIT_ASSET_ID, DEPOSIT_ID } from "./__mocks__/active-trades.mock";
import { DEPOSITABLE_ITEM_ID, IN_DEPOSIT_ITEM_ID } from "./__mocks__/inventory.mock";
import { createDepositRequest, DEPOSIT_COIN_VALUE, updatePriceInvalid } from "./__mocks__/deposit-writes.mock";

const NEW_PRICE = 600;
const NO_BIDS = 0;
const UNKNOWN_DEPOSIT_ID = 1;
const WITH_BIDS = activeDeposit({ metadata: { ...activeDeposit().metadata, auction_number_of_bids: 2 } });
const BAD_REQUEST = { httpStatus: HttpStatus.BAD_REQUEST, message: "{}" };

const depositOf = async (http: CsgDepositHttpFakeAdapter, depositId: number) =>
    (await http.getActiveTrades()).data.deposits.find((deposit) => deposit.id === depositId);

describe("CsgDepositHttp", () => {
    describe("createDeposit", () => {
        it("Should return the documented response", async () => {
            const response = await new CsgDepositHttpFakeAdapter().createDeposit(createDepositRequest);

            expectTypeOf(response).toEqualTypeOf<CreateDeposit.Response>();
        });

        it("Should list the item as an active deposit at its coin value", async () => {
            const http = new CsgDepositHttpFakeAdapter();
            await http.createDeposit(createDepositRequest);

            const { data } = await http.getActiveTrades();

            expect(data.deposits).toContainEqual(
                expect.objectContaining({ item_id: DEPOSITABLE_ITEM_ID, total_value: DEPOSIT_COIN_VALUE }),
            );
        });

        it("Should give no receipt for an item already in a deposit", async () => {
            const http = new CsgDepositHttpFakeAdapter();

            const { data } = await http.createDeposit({ items: [{ id: IN_DEPOSIT_ITEM_ID, coin_value: 1 }] });

            expect(data).toEqual([]);
        });

        it("Should mark the deposited item invalid in the inventory", async () => {
            const http = new CsgDepositHttpFakeAdapter();
            await http.createDeposit(createDepositRequest);

            const { data } = await http.getInventory();

            expect(data.find((item) => item.id === DEPOSITABLE_ITEM_ID)?.invalid).toBeDefined();
        });

        it("Should refuse with too many requests when rate limited", async () => {
            const http = new CsgDepositHttpFakeAdapter({ failure: "rate-limited" });

            const creating = http.createDeposit(createDepositRequest);

            await expect(creating).rejects.toMatchObject({ httpStatus: HttpStatus.TOO_MANY_REQUESTS });
        });

        it("Should fail with a server error", async () => {
            const http = new CsgDepositHttpFakeAdapter({ failure: "server-error" });

            const creating = http.createDeposit(createDepositRequest);

            await expect(creating).rejects.toMatchObject({ httpStatus: HttpStatus.INTERNAL_SERVER_ERROR });
        });
    });

    describe("getDepositStatus", () => {
        it("Should report the deposit of a tracking code", async () => {
            const http = new CsgDepositHttpFakeAdapter();
            const { data } = await http.createDeposit(createDepositRequest);

            const status = await http.getDepositStatus({ trackingCode: data[0]!.tracking_code });

            expectTypeOf(status).toEqualTypeOf<GetDepositStatus.Response>();
            expect(status.data.item_id).toBe(DEPOSITABLE_ITEM_ID);
        });

        it("Should reject an unknown tracking code with a bad request", async () => {
            const checking = new CsgDepositHttpFakeAdapter().getDepositStatus({ trackingCode: "unknown" });

            await expect(checking).rejects.toMatchObject(BAD_REQUEST);
        });
    });

    describe("updatePrice", () => {
        it("Should change the deposit's coin value", async () => {
            const http = new CsgDepositHttpFakeAdapter();
            const response = await http.updatePrice({ depositIdOrAssetId: DEPOSIT_ID, coin_value: NEW_PRICE });

            expectTypeOf(response).toEqualTypeOf<UpdateDepositPrice.Response>();
            expect((await depositOf(http, DEPOSIT_ID))?.total_value).toBe(NEW_PRICE);
        });

        it("Should find the deposit by its asset id", async () => {
            const http = new CsgDepositHttpFakeAdapter();
            await http.updatePrice({ depositIdOrAssetId: DEPOSIT_ASSET_ID, coin_value: NEW_PRICE });

            const deposit = await depositOf(http, DEPOSIT_ID);

            expect(deposit?.total_value).toBe(NEW_PRICE);
        });

        it("Should reject an unknown deposit with the documented bad request", async () => {
            const http = new CsgDepositHttpFakeAdapter();

            const updating = http.updatePrice({ depositIdOrAssetId: UNKNOWN_DEPOSIT_ID, coin_value: NEW_PRICE });

            await expect(updating).rejects.toMatchObject({ message: JSON.stringify(updatePriceInvalid) });
        });
    });

    describe("cancelDeposit", () => {
        it("Should remove a deposit without bids from the active trades", async () => {
            const http = new CsgDepositHttpFakeAdapter();
            const response = await http.cancelDeposit({ deposit_id: DEPOSIT_ID });

            expectTypeOf(response).toEqualTypeOf<CancelDeposit.Response>();
            expect(await depositOf(http, DEPOSIT_ID)).toBeUndefined();
        });

        it("Should refuse to cancel a deposit with bids", async () => {
            const http = new CsgDepositHttpFakeAdapter({ deposits: [WITH_BIDS] });

            const cancelling = http.cancelDeposit({ deposit_id: DEPOSIT_ID });

            await expect(cancelling).rejects.toMatchObject(BAD_REQUEST);
        });
    });

    describe("sellNow", () => {
        it("Should sell an auction with bids", async () => {
            const http = new CsgDepositHttpFakeAdapter({ deposits: [WITH_BIDS] });

            const response = await http.sellNow({ deposit_id: DEPOSIT_ID });

            expectTypeOf(response).toEqualTypeOf<SellDepositNow.Response>();
            expect(response.auction_data.auction_number_of_bids).toBe(
                WITH_BIDS.metadata.auction_number_of_bids ?? NO_BIDS,
            );
        });

        it("Should refuse to sell an auction without bids", async () => {
            const selling = new CsgDepositHttpFakeAdapter().sellNow({ deposit_id: DEPOSIT_ID });

            await expect(selling).rejects.toMatchObject(BAD_REQUEST);
        });
    });

    describe("markAsSent", () => {
        it("Should mark the deposit as sent", async () => {
            const http = new CsgDepositHttpFakeAdapter();
            const response = await http.markAsSent({ deposit_id: DEPOSIT_ID });

            expectTypeOf(response).toEqualTypeOf<MarkDepositSent.Response>();
            expect((await depositOf(http, DEPOSIT_ID))?.status_message).toBe("Sent");
        });

        it("Should reject an unknown deposit with a bad request", async () => {
            const marking = new CsgDepositHttpFakeAdapter().markAsSent({ deposit_id: UNKNOWN_DEPOSIT_ID });

            await expect(marking).rejects.toMatchObject(BAD_REQUEST);
        });
    });

    describe("reads", () => {
        it("Should return active trades a caller can't mutate", async () => {
            const http = new CsgDepositHttpFakeAdapter();
            (await http.getActiveTrades()).data.deposits.pop();

            const response = await http.getActiveTrades();

            expectTypeOf(response).toEqualTypeOf<GetActiveTrades.Response>();
            expect(response.data.deposits).toHaveLength(1);
        });

        it("Should get a deposit's trade", async () => {
            const response = await new CsgDepositHttpFakeAdapter().getTrade({ depositId: DEPOSIT_ID, type: "deposit" });

            expectTypeOf(response).toEqualTypeOf<GetTrade.Response | GetTrade.NotFoundResponse>();
            expect(response.data).toMatchObject({ id: DEPOSIT_ID });
        });

        it("Should answer the documented not found for an unknown trade", async () => {
            const http = new CsgDepositHttpFakeAdapter();

            const response = await http.getTrade({ depositId: UNKNOWN_DEPOSIT_ID, type: "deposit" });

            expect(response.data).toEqual({ bid: null, deposit: null, withdrawal: null });
        });

        it("Should get the inventory", async () => {
            const response = await new CsgDepositHttpFakeAdapter().getInventory();

            expectTypeOf(response).toEqualTypeOf<GetInventory.Response>();
            expect(response.data.map((item) => item.id)).toEqual([IN_DEPOSIT_ITEM_ID, DEPOSITABLE_ITEM_ID]);
        });
    });
});
