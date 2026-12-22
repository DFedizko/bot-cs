import { TRADE_RECORD_ALERT, TRADE_RECORD_LOG_EVENTS } from "../../application/trade-record.log-events";
import type {
    HistoricalCredit,
    HistoricalPurchase,
    HistoricalSale,
    TradeHistory,
    TradeHistoryGateway,
} from "../../application/reconcile-trades/trade-history.gateway";
import type { CsgTradeHistoryHttp } from "../http/csgoempire/csg-trade-history.http";
import type { Logger } from "@/packages/application/logger";
import { RecommendedPrice } from "@/contexts/shared-kernel/domain/recommended-price";
import type { GetTrade, Trade } from "../http/csgoempire/get-trade";
import type {
    DepositInvoiceTransaction,
    Transaction,
    WithdrawalInvoiceTransaction,
} from "../http/csgoempire/get-transactions";

export class TradeHistoryGatewayCsgAdapter implements TradeHistoryGateway {
    private static readonly FIRST_PAGE = 1;
    private static readonly COMPLETE = 300;
    private static readonly DECLINED = 301;
    private static readonly TRADE_COMPLETED = 6;
    private static readonly MS_PER_SECOND = 1000;
    private static readonly BASIS_POINTS_PER_PERCENT = 100;
    private static readonly DEPOSIT_INVOICES = "deposit_invoices";
    private static readonly WITHDRAWAL_INVOICES = "withdrawal_invoices";
    private static readonly WITHDRAWAL_TYPE = "P2P Withdrawal";

    constructor(
        private readonly http: CsgTradeHistoryHttp,
        private readonly logger: Logger,
    ) {}

    async readSince(since: number): Promise<TradeHistory> {
        const transactions = await this.readPagesFrom(TradeHistoryGatewayCsgAdapter.FIRST_PAGE, since);
        const purchases = await this.purchasesIn(transactions);
        return {
            purchases,
            credits: this.creditsIn(transactions),
            syncedUntil: this.syncedUntil(transactions, since),
        };
    }

    async findSale(depositId: number): Promise<HistoricalSale | undefined> {
        const trade = this.tradeOf(await this.http.getTrade({ id: depositId, type: "deposit" }));
        if (!trade) return undefined;
        return {
            depositId: trade.id,
            saleCents: trade.total_value,
            soldAt: this.millisecondsOf(trade.metadata.seller_clicked_send_at),
            reversibleAt: this.millisecondsOf(trade.metadata.completed_but_reversible_at),
            reversalWindowEndsAt: this.millisecondsOf(trade.metadata.trade_protection_end_at),
        };
    }

    private async readPagesFrom(page: number, since: number): Promise<Transaction[]> {
        const { data, next_page_url } = await this.http.getTransactions({ page });
        const recent = data.filter((transaction) => transaction.timestamp_raw >= since);
        if (recent.length < data.length || next_page_url === null) return recent;
        return [...recent, ...(await this.readPagesFrom(page + 1, since))];
    }

    private async purchasesIn(transactions: Transaction[]): Promise<HistoricalPurchase[]> {
        const completed = transactions.filter((transaction) => this.isCompletedPurchase(transaction));
        const purchases = await Promise.all(completed.map((invoice) => this.purchaseOf(invoice)));
        return purchases
            .filter((purchase): purchase is HistoricalPurchase => purchase !== undefined)
            .toSorted((earlier, later) => earlier.boughtAt - later.boughtAt);
    }

    private isCompletedPurchase(transaction: Transaction): transaction is WithdrawalInvoiceTransaction {
        return (
            this.isWithdrawal(transaction) &&
            transaction.type.startsWith(TradeHistoryGatewayCsgAdapter.WITHDRAWAL_TYPE) &&
            transaction.data.status === TradeHistoryGatewayCsgAdapter.COMPLETE
        );
    }

    private isWithdrawal(transaction: Transaction): transaction is WithdrawalInvoiceTransaction {
        return transaction.key === TradeHistoryGatewayCsgAdapter.WITHDRAWAL_INVOICES;
    }

    private async purchaseOf(invoice: WithdrawalInvoiceTransaction): Promise<HistoricalPurchase | undefined> {
        const request = { id: invoice.data.metadata.deposit_id, type: "withdrawal" } as const;
        const trade = this.tradeOf(await this.http.getTrade(request));
        if (!trade) return undefined;
        this.alertUnlikeDeposit(trade, request.id);
        return {
            purchaseId: trade.id,
            depositId: invoice.data.metadata.deposit_id,
            marketHashName: trade.item.market_name,
            wearFloat: trade.item.wear ?? null,
            purchaseCents: trade.total_value,
            recommendedCents: RecommendedPrice.centsFromCoins(trade.item.suggested_price, trade.total_value),
            aboveRecommendedBps: this.basisPointsOf(invoice.data.metadata.above_recommended_price),
            boughtAt: invoice.timestamp_raw,
            receivedAt: this.receivedAtOf(trade),
        };
    }

    private basisPointsOf(percent: number | null | undefined): number | null {
        if (percent === null || percent === undefined) return null;
        return Math.round(percent * TradeHistoryGatewayCsgAdapter.BASIS_POINTS_PER_PERCENT);
    }

    private alertUnlikeDeposit(trade: Trade, depositId: number): void {
        if (trade.item_id === depositId) return;
        this.logger.error(TRADE_RECORD_LOG_EVENTS.INVOICE_MISMATCH, {
            purchaseId: trade.id,
            itemId: trade.item_id,
            depositId,
            alert: TRADE_RECORD_ALERT,
        });
    }

    private tradeOf(response: GetTrade.Response | GetTrade.NotFoundResponse): Trade | undefined {
        const data = response.data;
        return data && "id" in data ? data : undefined;
    }

    private receivedAtOf(trade: Trade): number | null {
        if (trade.status !== TradeHistoryGatewayCsgAdapter.TRADE_COMPLETED) return null;
        return Date.parse(`${trade.updated_at.replace(" ", "T")}Z`);
    }

    private creditsIn(transactions: Transaction[]): HistoricalCredit[] {
        const payments = transactions.filter((transaction) => this.isCreditPayment(transaction));
        const byInvoice = Map.groupBy(payments, (payment) => payment.data.id);
        return [...byInvoice.values()]
            .map((invoices) => this.creditOf(invoices))
            .toSorted((earlier, later) => earlier.creditedAt - later.creditedAt);
    }

    private isCreditPayment(transaction: Transaction): transaction is DepositInvoiceTransaction {
        if (transaction.key !== TradeHistoryGatewayCsgAdapter.DEPOSIT_INVOICES) return false;
        const deposit = transaction as DepositInvoiceTransaction;
        const blocked = deposit.data.metadata.partial_payment?.blocked_at;
        const stillBlocked = blocked != null && deposit.data.metadata.partial_payment?.unblocked_at == null;
        return deposit.data.status === TradeHistoryGatewayCsgAdapter.COMPLETE && !stillBlocked;
    }

    private creditOf(payments: DepositInvoiceTransaction[]): HistoricalCredit {
        const last = payments.reduce((latest, payment) =>
            payment.timestamp_raw > latest.timestamp_raw ? payment : latest,
        );
        return {
            assetId: String(last.data.metadata.item.asset_id),
            marketHashName: last.data.metadata.item.market_name,
            creditedCents: last.data.metadata.expected_price,
            creditedAt: last.timestamp_raw,
        };
    }

    private syncedUntil(transactions: Transaction[], since: number): number {
        const times = transactions.map((transaction) => transaction.timestamp_raw);
        const pending = transactions.filter((transaction) => this.isPendingWithdrawal(transaction));
        if (pending.length > 0) return Math.min(...pending.map((transaction) => transaction.timestamp_raw));
        return Math.max(since, ...times);
    }

    private isPendingWithdrawal(transaction: Transaction): boolean {
        if (!this.isWithdrawal(transaction)) return false;
        const status = transaction.data.status;
        return status !== TradeHistoryGatewayCsgAdapter.COMPLETE && status !== TradeHistoryGatewayCsgAdapter.DECLINED;
    }

    private millisecondsOf(seconds: number | undefined): number | null {
        return seconds === undefined ? null : seconds * TradeHistoryGatewayCsgAdapter.MS_PER_SECOND;
    }
}
