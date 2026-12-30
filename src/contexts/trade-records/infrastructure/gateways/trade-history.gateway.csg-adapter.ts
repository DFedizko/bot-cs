import { DepositEnding } from "@/contexts/shared-kernel/events/deposit-ending";
import { TRADE_RECORD_ALERT, TRADE_RECORD_LOG_EVENTS } from "../../application/trade-record.log-events";
import { CsgItemDetails } from "./csg-item-details";
import { CsgInvoiceStatuses, type InvoiceTransaction } from "./csg-invoice-statuses";
import {
    InvoiceKind,
    type HistoricalCredit,
    type HistoricalPurchase,
    type HistoricalSale,
    type PurchaseInvoice,
    type PurchaseRefund,
    type TradeHistory,
    type TradeHistoryGateway,
    type SaleEnding,
    type UnknownInvoice,
} from "../../application/reconcile-trades/trade-history.gateway";
import type { CsgTradeHistoryHttp } from "../http/csgoempire/csg-trade-history.http";
import type { Logger } from "@/packages/application/logger";
import { RecommendedPrice } from "@/contexts/shared-kernel/domain/recommended-price";
import type { GetTrade, Trade } from "../http/csgoempire/get-trade";
import type {
    DepositInvoiceTransaction,
    Transaction,
    TransactionItem,
    WithdrawalInvoiceTransaction,
} from "../http/csgoempire/get-transactions";

type InvoiceSubject = Pick<UnknownInvoice, "kind" | "depositId" | "assetId" | "marketHashName">;

export class TradeHistoryGatewayCsgAdapter implements TradeHistoryGateway {
    private static readonly FIRST_PAGE = 1;
    private static readonly TRADE_COMPLETED = 6;
    private static readonly TRADE_CREDITED = 10;
    private static readonly PAID_TRADES: number[] = [
        TradeHistoryGatewayCsgAdapter.TRADE_COMPLETED,
        TradeHistoryGatewayCsgAdapter.TRADE_CREDITED,
    ];
    private static readonly TRADE_REVERSIBLE = 13;
    private static readonly TRADE_ERROR = -1;
    private static readonly TRADE_DECLINED = 7;
    private static readonly TRADE_CANCELED = 8;
    private static readonly TRADE_TIMED_OUT = 9;
    private static readonly TRADE_DISPUTED = 11;
    private static readonly TRADE_REVERSED = 14;
    private static readonly SALE_ENDINGS = new Map<number, DepositEnding>([
        [TradeHistoryGatewayCsgAdapter.TRADE_DISPUTED, DepositEnding.DISPUTED],
        [TradeHistoryGatewayCsgAdapter.TRADE_REVERSED, DepositEnding.REVERSED],
    ]);
    private static readonly TIMED_OUT_REVERSIBLE = 15;
    private static readonly CANCELLED_TRADES: number[] = [
        TradeHistoryGatewayCsgAdapter.TRADE_ERROR,
        TradeHistoryGatewayCsgAdapter.TRADE_DECLINED,
        TradeHistoryGatewayCsgAdapter.TRADE_CANCELED,
        TradeHistoryGatewayCsgAdapter.TRADE_TIMED_OUT,
        TradeHistoryGatewayCsgAdapter.TRADE_REVERSED,
        TradeHistoryGatewayCsgAdapter.TIMED_OUT_REVERSIBLE,
    ];
    private static readonly MS_PER_SECOND = 1000;
    private static readonly BASIS_POINTS_PER_PERCENT = 100;
    private static readonly PURCHASE_TYPES = ["P2P Withdrawal", "P2P Auction Bid"];

    constructor(
        private readonly http: CsgTradeHistoryHttp,
        private readonly logger: Logger,
    ) {}

    async readSince(since: number): Promise<TradeHistory> {
        const transactions = await this.readPagesFrom(TradeHistoryGatewayCsgAdapter.FIRST_PAGE, since);
        const purchases = this.purchasesIn(transactions);
        return {
            purchases,
            refunds: this.refundsIn(transactions, purchases),
            credits: this.creditsIn(transactions),
            unknownInvoices: this.unknownInvoicesIn(transactions),
            syncedUntil: this.syncedUntil(transactions, since),
        };
    }

    async findPurchase(depositId: number): Promise<HistoricalPurchase | undefined> {
        const trade = this.tradeOf(await this.http.getTrade({ id: depositId, type: "withdrawal" }));
        if (!trade) return undefined;
        this.alertUnlikeDeposit(trade, depositId);
        return this.purchaseOf(trade, depositId);
    }

    async findPurchaseById(purchaseId: number): Promise<HistoricalPurchase | undefined> {
        const trade = this.tradeOf(await this.http.getTrade({ id: purchaseId, type: "withdrawal" }));
        return trade?.id === purchaseId ? this.purchaseOf(trade, trade.item_id) : undefined;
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
            completedAt: this.completedAtOf(trade),
            paid: this.isPaid(trade),
            ending: this.endingOf(trade),
        };
    }

    private completedAtOf(trade: Trade): number | null {
        return this.isPaid(trade) ? this.timeOf(trade.updated_at) : null;
    }

    private isPaid({ status }: Trade): boolean {
        return TradeHistoryGatewayCsgAdapter.PAID_TRADES.includes(status);
    }

    private endingOf(trade: Trade): SaleEnding | null {
        const ending = TradeHistoryGatewayCsgAdapter.SALE_ENDINGS.get(trade.status);
        return ending === undefined ? null : { as: ending, at: this.timeOf(trade.updated_at) };
    }

    private purchaseOf(trade: Trade, depositId: number): HistoricalPurchase {
        return {
            purchaseId: trade.id,
            depositId,
            marketHashName: trade.item.market_name,
            wearFloat: trade.item.wear ?? null,
            itemDetails: CsgItemDetails.of(trade.item),
            purchaseCents: trade.total_value,
            purchaseReferenceCents: RecommendedPrice.centsFromCoins(trade.item.suggested_price, trade.total_value),
            boughtAt: this.timeOf(trade.created_at),
            receivedAt: this.receivedAtOf(trade),
            cancelledAt: this.cancelledAtOf(trade),
        };
    }

    private async readPagesFrom(page: number, since: number): Promise<Transaction[]> {
        const { data, next_page_url } = await this.http.getTransactions({ page });
        const recent = data.filter((transaction) => transaction.timestamp_raw >= since);
        if (recent.length < data.length || next_page_url === null) return recent;
        return [...recent, ...(await this.readPagesFrom(page + 1, since))];
    }

    private purchasesIn(transactions: Transaction[]): PurchaseInvoice[] {
        return transactions
            .filter((transaction) => this.isPurchase(transaction))
            .map((transaction) => this.invoiceOf(transaction))
            .toSorted((earlier, later) => earlier.boughtAt - later.boughtAt);
    }

    private isPurchase(transaction: Transaction): transaction is WithdrawalInvoiceTransaction {
        return this.isItemWithdrawal(transaction) && CsgInvoiceStatuses.isBought(transaction);
    }

    private isItemWithdrawal(transaction: Transaction): transaction is WithdrawalInvoiceTransaction {
        return (
            CsgInvoiceStatuses.isWithdrawal(transaction) &&
            TradeHistoryGatewayCsgAdapter.PURCHASE_TYPES.some((type) => transaction.type.startsWith(type))
        );
    }

    private invoiceOf({ data, timestamp_raw }: WithdrawalInvoiceTransaction): PurchaseInvoice {
        return {
            invoiceId: data.id,
            depositId: data.metadata.deposit_id,
            aboveReferenceBps: this.basisPointsOf(data.metadata.above_recommended_price),
            boughtAt: timestamp_raw,
        };
    }

    private basisPointsOf(percent: number | null | undefined): number | null {
        if (percent === null || percent === undefined) return null;
        return Math.round(percent * TradeHistoryGatewayCsgAdapter.BASIS_POINTS_PER_PERCENT);
    }

    private refundsIn(transactions: Transaction[], purchases: PurchaseInvoice[]): PurchaseRefund[] {
        const standing = new Set(purchases.map(({ depositId }) => depositId));
        const refunded = transactions
            .filter((transaction) => this.isItemWithdrawal(transaction))
            .filter((transaction) => !standing.has(transaction.data.metadata.deposit_id));
        const byInvoice = Map.groupBy(refunded, (transaction) => transaction.data.id);
        return [...byInvoice.values()]
            .filter((payments) => this.isRefundedPurchase(payments))
            .map((payments) => this.refundOf(payments));
    }

    private isRefundedPurchase(payments: WithdrawalInvoiceTransaction[]): boolean {
        const [{ data }] = payments;
        if (data.status === CsgInvoiceStatuses.REVERSAL_DONE) return true;
        return data.status === CsgInvoiceStatuses.DECLINED && this.isRefundedAfterAuction(payments);
    }

    private isRefundedAfterAuction(payments: WithdrawalInvoiceTransaction[]): boolean {
        const endsAt = this.millisecondsOf(payments[0].data.metadata.auction_ends_at);
        return endsAt === null || this.lastPaidAt(payments) > endsAt;
    }

    private refundOf(payments: WithdrawalInvoiceTransaction[]): PurchaseRefund {
        const [{ data }] = payments;
        return {
            invoiceId: data.id,
            depositId: data.metadata.deposit_id,
            reversed: data.status === CsgInvoiceStatuses.REVERSAL_DONE,
            refundedAt: this.lastPaidAt(payments),
        };
    }

    private lastPaidAt(payments: WithdrawalInvoiceTransaction[]): number {
        return Math.max(...payments.map((payment) => payment.timestamp_raw));
    }

    private creditsIn(transactions: Transaction[]): HistoricalCredit[] {
        const payments = transactions.filter((transaction) => this.isCreditPayment(transaction));
        const byInvoice = Map.groupBy(payments, (payment) => payment.data.id);
        return [...byInvoice.values()]
            .map((invoices) => this.creditOf(invoices))
            .toSorted((earlier, later) => earlier.datedAt - later.datedAt);
    }

    private isCreditPayment(transaction: Transaction): transaction is DepositInvoiceTransaction {
        return CsgInvoiceStatuses.isDeposit(transaction) && CsgInvoiceStatuses.isCredited(transaction);
    }

    private creditOf(payments: DepositInvoiceTransaction[]): HistoricalCredit {
        const last = payments.reduce((latest, payment) =>
            payment.timestamp_raw > latest.timestamp_raw ? payment : latest,
        );
        return {
            invoiceId: last.data.id,
            assetId: String(last.data.metadata.item.asset_id),
            marketHashName: last.data.metadata.item.market_name,
            creditedCents: last.data.metadata.expected_price,
            datedAt: last.timestamp_raw,
        };
    }

    private syncedUntil(transactions: Transaction[], since: number): number {
        const times = transactions.map((transaction) => transaction.timestamp_raw);
        const pending = transactions.filter((transaction) => CsgInvoiceStatuses.isPending(transaction));
        if (pending.length > 0) return Math.min(...pending.map((transaction) => transaction.timestamp_raw));
        return Math.max(since, ...times);
    }

    private unknownInvoicesIn(transactions: Transaction[]): UnknownInvoice[] {
        return transactions
            .filter((transaction) => CsgInvoiceStatuses.isInvoice(transaction))
            .filter((invoice) => !CsgInvoiceStatuses.isKnown(invoice))
            .map((invoice) => ({
                ...this.subjectOf(invoice),
                invoiceId: invoice.data.id,
                status: invoice.data.status,
                statusName: invoice.data.status_name,
            }));
    }

    private subjectOf(invoice: InvoiceTransaction): InvoiceSubject {
        if (CsgInvoiceStatuses.isWithdrawal(invoice)) {
            const depositId = invoice.data.metadata.deposit_id ?? null;
            return { kind: InvoiceKind.WITHDRAWAL, depositId, assetId: null, marketHashName: null };
        }
        const item = invoice.data.metadata.item as TransactionItem | undefined;
        const assetId = item ? String(item.asset_id) : null;
        return { kind: InvoiceKind.DEPOSIT, depositId: null, assetId, marketHashName: item?.market_name ?? null };
    }

    private tradeOf(response: GetTrade.Response | GetTrade.NotFoundResponse): Trade | undefined {
        const data = response.data;
        return data && "id" in data ? data : undefined;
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

    private receivedAtOf(trade: Trade): number | null {
        if (trade.metadata.verified_as_accepted_by_automation === false) return null;
        const handedOverAt = this.millisecondsOf(trade.metadata.completed_but_reversible_at);
        if (trade.status === TradeHistoryGatewayCsgAdapter.TRADE_REVERSIBLE) return handedOverAt;
        if (trade.status !== TradeHistoryGatewayCsgAdapter.TRADE_COMPLETED) return null;
        return handedOverAt ?? this.timeOf(trade.updated_at);
    }

    private cancelledAtOf(trade: Trade): number | null {
        if (!TradeHistoryGatewayCsgAdapter.CANCELLED_TRADES.includes(trade.status)) return null;
        return this.timeOf(trade.updated_at);
    }

    private timeOf(reported: string): number {
        return Date.parse(`${reported.replace(" ", "T")}Z`);
    }

    private millisecondsOf(seconds: number | null | undefined): number | null {
        return seconds === undefined || seconds === null ? null : seconds * TradeHistoryGatewayCsgAdapter.MS_PER_SECOND;
    }
}
