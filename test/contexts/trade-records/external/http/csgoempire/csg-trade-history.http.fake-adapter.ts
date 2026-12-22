// Docs: https://docs.csgoempire.com/reference/transaction-history.md and get-trade.md, checked 2026-12-09;
// shapes completed from the account's real read-only responses of that day.
import type { CsgTradeHistoryHttp } from "@/contexts/trade-records/infrastructure/http/csgoempire/csg-trade-history.http";
import type { GetTrade, Trade } from "@/contexts/trade-records/infrastructure/http/csgoempire/get-trade";
import type {
    GetTransactions,
    Transaction,
} from "@/contexts/trade-records/infrastructure/http/csgoempire/get-transactions";
import { HttpError } from "@/packages/infrastructure/http/errors/http.error";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { tradeFound, tradeNotFound } from "./__mocks__/trades.mock";
import { transactionsPage } from "./__mocks__/transactions.mock";

export type CsgTradeHistoryScenario = {
    transactions?: Transaction[];
    withdrawals?: Trade[];
    deposits?: Trade[];
    withdrawalsUnderDeposit?: [number, Trade][];
    callsBeforeLimit?: number;
    rateLimitedCalls?: number;
};

export class CsgTradeHistoryHttpFakeAdapter implements CsgTradeHistoryHttp {
    readonly calls: string[] = [];
    private transactions: Transaction[];
    private readonly withdrawals: Map<number, Trade>;
    private readonly deposits: Map<number, Trade>;
    private readonly callsBeforeLimit: number;
    private rateLimitedCalls: number;

    constructor(scenario: CsgTradeHistoryScenario = {}) {
        this.transactions = [];
        this.append(...(scenario.transactions ?? []));
        this.withdrawals = new Map([
            ...(scenario.withdrawals ?? []).map((trade): [number, Trade] => [trade.item_id, trade]),
            ...(scenario.withdrawalsUnderDeposit ?? []),
        ]);
        this.deposits = new Map((scenario.deposits ?? []).map((trade) => [trade.id, trade]));
        this.callsBeforeLimit = scenario.callsBeforeLimit ?? 0;
        this.rateLimitedCalls = scenario.rateLimitedCalls ?? 0;
    }

    append(...transactions: Transaction[]): void {
        this.transactions = [...this.transactions, ...structuredClone(transactions)].toSorted(
            (newer, older) => older.timestamp_raw - newer.timestamp_raw,
        );
    }

    replaceWith(...transactions: Transaction[]): void {
        this.transactions = [];
        this.append(...transactions);
    }

    knowDeposits(...deposits: Trade[]): void {
        this.deposits.clear();
        deposits.forEach((trade) => this.deposits.set(trade.id, trade));
    }

    knowWithdrawals(...withdrawals: Trade[]): void {
        this.withdrawals.clear();
        withdrawals.forEach((trade) => this.withdrawals.set(trade.item_id, trade));
    }

    async getTransactions({ page }: GetTransactions.Request): Promise<GetTransactions.Response> {
        this.answer(`transactions:${page}`);
        return structuredClone(transactionsPage(this.transactions, page));
    }

    async getTrade({ id, type }: GetTrade.Request): Promise<GetTrade.Response | GetTrade.NotFoundResponse> {
        this.answer(`${type}:${id}`);
        const trades = type === "withdrawal" ? this.withdrawals : this.deposits;
        const trade = trades.get(id) ?? [...trades.values()].find((known) => known.id === id);
        return trade ? tradeFound(structuredClone(trade)) : tradeNotFound();
    }

    private answer(call: string): void {
        this.calls.push(call);
        if (this.calls.length <= this.callsBeforeLimit || this.rateLimitedCalls === 0) return;
        this.rateLimitedCalls -= 1;
        throw new HttpError({ code: "TOO_MANY_REQUESTS", status: HttpStatus.TOO_MANY_REQUESTS });
    }
}
