import type { GetActiveTrades } from "@/contexts/trade-records/infrastructure/http/csgoempire/get-active-trades";
import type { GetTrade } from "@/contexts/trade-records/infrastructure/http/csgoempire/get-trade";
import type { GetTransactions } from "@/contexts/trade-records/infrastructure/http/csgoempire/get-transactions";
import { HttpError } from "@/packages/infrastructure/http/errors/http.error";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { CsgTradeHistoryHttpFakeAdapter } from "./csg-trade-history.http.fake-adapter";
import { MP7_DEPOSIT_ID, mp7Deposit, mp7Withdrawal } from "./__mocks__/trades.mock";
import { settledWithdrawal, wonWithdrawal } from "./__mocks__/auction-purchases.mock";
import {
    creditTransaction,
    MP7_ITEM_ID_WHEN_BOUGHT,
    purchaseTransaction,
    tipTransaction,
} from "./__mocks__/transactions.mock";

const FIRST_PAGE = 1;
const PER_PAGE = 20;
const MORE_THAN_A_PAGE = 21;
const UNKNOWN_ID = 1;
const manyPurchases = () =>
    Array.from({ length: MORE_THAN_A_PAGE }, (_, index) => purchaseTransaction({ at: index + 1 }));

const ACTIVE_STATUSES = [2, 3, 4, 5, 13];

describe("CsgTradeHistoryHttpFakeAdapter", () => {
    describe("getTransactions", () => {
        it("Should answer a page of the documented shape", async () => {
            const fake = new CsgTradeHistoryHttpFakeAdapter({ transactions: [tipTransaction()] });

            const response = await fake.getTransactions({ page: FIRST_PAGE });

            expectTypeOf(response).toEqualTypeOf<GetTransactions.Response>();
            expect(response).toMatchObject({ success: true, current_page: FIRST_PAGE, total: 1 });
        });

        it("Should list the newest transactions first", async () => {
            const fake = new CsgTradeHistoryHttpFakeAdapter({
                transactions: [purchaseTransaction(), creditTransaction()],
            });

            const { data } = await fake.getTransactions({ page: FIRST_PAGE });

            expect(data.map(({ key }) => key)).toEqual(["deposit_invoices", "withdrawal_invoices"]);
        });

        it("Should show the transactions that happen later", async () => {
            const fake = new CsgTradeHistoryHttpFakeAdapter({ transactions: [purchaseTransaction()] });
            fake.append(creditTransaction());

            const { total } = await fake.getTransactions({ page: FIRST_PAGE });

            expect(total).toBe(2);
        });

        it("Should split the history in pages of twenty with a next page url", async () => {
            const fake = new CsgTradeHistoryHttpFakeAdapter({ transactions: manyPurchases() });

            const page = await fake.getTransactions({ page: FIRST_PAGE });

            expect(page).toMatchObject({ per_page: PER_PAGE, last_page: 2, next_page_url: "user/transactions?page=2" });
        });

        it("Should answer 429 while CSGOEmpire rate limits the account", async () => {
            const fake = new CsgTradeHistoryHttpFakeAdapter({ rateLimitedCalls: 1 });

            const call = fake.getTransactions({ page: FIRST_PAGE });

            await expect(call).rejects.toMatchObject({ httpStatus: HttpStatus.TOO_MANY_REQUESTS });
            await expect(call).rejects.toBeInstanceOf(HttpError);
        });
    });

    describe("getTrade", () => {
        it("Should find a withdrawal by the id of the item it bought", async () => {
            const fake = new CsgTradeHistoryHttpFakeAdapter({ withdrawals: [mp7Withdrawal()] });

            const response = await fake.getTrade({ id: MP7_ITEM_ID_WHEN_BOUGHT, type: "withdrawal" });

            expectTypeOf(response).toEqualTypeOf<GetTrade.Response | GetTrade.NotFoundResponse>();
            expect(response).toEqual({ success: true, data: mp7Withdrawal() });
        });

        it("Should find a deposit by its deposit id", async () => {
            const fake = new CsgTradeHistoryHttpFakeAdapter({ deposits: [mp7Deposit()] });

            const response = await fake.getTrade({ id: MP7_DEPOSIT_ID, type: "deposit" });

            expect(response).toEqual({ success: true, data: mp7Deposit() });
        });

        it("Should answer success without data for a trade it does not know", async () => {
            const fake = new CsgTradeHistoryHttpFakeAdapter();

            const response = await fake.getTrade({ id: UNKNOWN_ID, type: "deposit" });

            expect(response).toEqual({ success: true });
        });
    });

    describe("getActiveTrades", () => {
        it("Should list the received purchases still trade locked, not the settled ones", async () => {
            const settled = { ...settledWithdrawal(), id: UNKNOWN_ID, item_id: UNKNOWN_ID };
            const fake = new CsgTradeHistoryHttpFakeAdapter({ withdrawals: [wonWithdrawal(), settled] });

            const response = await fake.getActiveTrades();

            expectTypeOf(response).toEqualTypeOf<GetActiveTrades.Response>();
            expect(response).toEqual({ success: true, data: { deposits: [], withdrawals: [wonWithdrawal()] } });
        });

        it("Should list the deposits still in progress, not the ended ones", async () => {
            const active = ACTIVE_STATUSES.map((status) => mp7Deposit({ id: MP7_DEPOSIT_ID + status, status }));
            const fake = new CsgTradeHistoryHttpFakeAdapter({ deposits: [mp7Deposit(), ...active] });

            const response = await fake.getActiveTrades();

            expect(response.data.deposits).toEqual(active);
        });

        it("Should answer 429 while CSGOEmpire rate limits the account", async () => {
            const fake = new CsgTradeHistoryHttpFakeAdapter({ rateLimitedCalls: 1 });

            await expect(fake.getActiveTrades()).rejects.toMatchObject({ httpStatus: HttpStatus.TOO_MANY_REQUESTS });
        });
    });
});
