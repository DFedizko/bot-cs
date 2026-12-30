// Docs: https://docs.csgoempire.com/reference/websocket-events.md (trade_status withdrawal), mark-as-received.md,
// dispute-trade.md and get-active-trades.md, checked 2026-12-25. Endings: production.
// 201 as the first status and the item details that may be missing: production. That active trades list a 201: a guess.
// Trade lock of a received purchase: real read-only responses, checked 2026-12-26. That it leaves the active trades
// once the lock ends is not confirmed.
// Item details (stickers with slots, keychains): real read-only responses, checked 2026-12-28.
import type { TradeWithdrawal } from "@/contexts/delivery/infrastructure/http/csgoempire/types/trade-withdrawal";
import type { DecimalCoins } from "@/contexts/delivery/infrastructure/http/csgoempire/types/decimal-coins";
import { tradeWithdrawal } from "@/contexts/delivery/external/http/csgoempire/__mocks__/trade-withdrawal.mock";
import type { CsgAccountFake } from "./csg-account.fake";
import type { Lot } from "./csg-auctions.fake";
import { csgRefusal } from "./__mocks__/csg-failures.mock";
import { csgDate, secondsOf } from "./csg-time.fake";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";

type Purchase = { buyer: CsgAccountFake; lot: Lot; trade: TradeWithdrawal };

const FIRST_TRADE_ID = 61_000_001;
const FIRST_OFFER_ID = 91_000_001;
const CENTS_PER_COIN = 100;
const SECOND_MS = 1_000;
const MINUTE_MS = 60 * SECOND_MS;
const HOUR_MS = 60 * MINUTE_MS;
const PROTECTION_MS = 7 * 24 * HOUR_MS;
const LOCK_ENDS_PAST_HOUR_MS = 10 * MINUTE_MS;
const LOCK_END_SHOWN_AFTER_MS = 65 * SECOND_MS;
const SENDING_WINDOW_MS = 30 * 60_000;
const PROCESSING = { status: 201, status_message: "Processing" } as const;
const SENDING = { status: 3, status_message: "Sending" } as const;
const SENT = { status: 5, status_message: "Sent" } as const;
const CANCELED = { status: 8, status_message: "Canceled" } as const;
const DISPUTED = { status: 11, status_message: "Disputed" } as const;
const REVERSIBLE = { status: 13, status_message: "Completed But Reversible" } as const;
const NOT_SENT_YET = {
    asset_id: undefined,
    wear: undefined,
    preview_id: undefined,
    stickers: undefined,
    keychains: undefined,
};
const OPEN_STATUSES = [PROCESSING.status, SENDING.status, SENT.status, DISPUTED.status] as number[];

export class CsgPurchasesFake {
    startsProcessing = false;
    readonly disputes: number[] = [];
    readonly receipts: number[] = [];
    private readonly purchases = new Map<number, Purchase>();

    open(buyer: CsgAccountFake, lot: Lot, cents: number): { id: number; tradeoffer_id: number } {
        const id = FIRST_TRADE_ID + this.purchases.size;
        const tradeoffer_id = FIRST_OFFER_ID + this.purchases.size;
        const metadata = { item_validation: { validItemDetected: false }, expires_at: this.deadline() };
        const opened = {
            id,
            tradeoffer_id,
            item_id: lot.depositId,
            total_value: cents,
            item: this.itemOf(lot),
            metadata,
        };
        const first = this.startsProcessing ? PROCESSING : SENDING;
        const trade = tradeWithdrawal({ ...opened, ...first, created_at: csgDate(), updated_at: csgDate() });
        this.purchases.set(id, { buyer, lot, trade });
        this.report(id, {});
        return { id, tradeoffer_id };
    }

    idOf(depositId: number): number {
        const [id] = [...this.purchases].find(([, { lot }]) => lot.depositId === depositId) ?? [];
        if (id === undefined) throw new Error(`Item ${depositId} has no purchase yet`);
        return id;
    }

    sellerConfirms(depositId: number): void {
        this.report(this.idOf(depositId), SENDING);
    }

    sellerSends(depositId: number): void {
        const id = this.idOf(depositId);
        const { lot, trade } = this.purchaseOf(id);
        const partner = { ...tradeWithdrawal().metadata.partner!, steam_id: lot.sellerSteamId };
        const validated = { validItemDetected: true, validatedAt: secondsOf(Date.now()) };
        const metadata = { item_validation: validated, expires_at: this.deadline(), partner };
        this.report(id, { ...SENT, metadata, item: { ...trade.item, asset_id: Number(lot.assetId) } });
    }

    completes(depositId: number, message: string = REVERSIBLE.status_message): void {
        this.complete(this.idOf(depositId), message);
    }

    fails(depositId: number, message: string = CANCELED.status_message): void {
        const id = this.idOf(depositId);
        const { buyer, trade } = this.purchaseOf(id);
        buyer.balance += trade.total_value;
        this.report(id, { ...CANCELED, status_message: message });
    }

    markReceived(offerId: number): { success: true } {
        const [id] = this.findByOffer(offerId);
        this.receipts.push(id);
        this.complete(id, REVERSIBLE.status_message);
        return { success: true };
    }

    dispute(offerId: number): { success: true } {
        const [id] = this.findByOffer(offerId);
        this.disputes.push(id);
        this.report(id, DISPUTED);
        return { success: true };
    }

    activeOf(account: CsgAccountFake): TradeWithdrawal[] {
        return this.tradesOf(account).filter(
            (trade) => OPEN_STATUSES.includes(trade.status) || this.isTradeLocked(trade),
        );
    }

    tradeFor(account: CsgAccountFake, id: number): TradeWithdrawal | undefined {
        return this.tradesOf(account).find((trade) => trade.id === id || trade.item_id === id);
    }

    repeatEndings(account: CsgAccountFake): void {
        this.tradesOf(account)
            .filter(({ status }) => !OPEN_STATUSES.includes(status))
            .forEach((data) => account.socket.receive("trade_status", [{ type: "withdrawal", data }]));
    }

    tradesOf(account: CsgAccountFake): TradeWithdrawal[] {
        return [...this.purchases.values()]
            .filter(({ buyer }) => buyer === account)
            .map(({ trade }) => this.withLockEnd(trade));
    }

    private isTradeLocked(trade: TradeWithdrawal): boolean {
        return trade.status === REVERSIBLE.status && Date.now() < this.lockEndOf(trade);
    }

    private withLockEnd(trade: TradeWithdrawal): TradeWithdrawal {
        const { completed_but_reversible_at: receivedAt } = trade.metadata;
        if (!receivedAt || Date.now() < receivedAt * SECOND_MS + LOCK_END_SHOWN_AFTER_MS) return trade;
        const trade_protection_end_at = secondsOf(this.lockEndOf(trade));
        return { ...trade, metadata: { ...trade.metadata, trade_protection_end_at } };
    }

    private lockEndOf({ metadata }: TradeWithdrawal): number {
        const weekLater = metadata.completed_but_reversible_at! * SECOND_MS + PROTECTION_MS;
        return Math.ceil(weekLater / HOUR_MS) * HOUR_MS + LOCK_ENDS_PAST_HOUR_MS;
    }

    private purchaseOf(id: number): Purchase {
        return this.purchases.get(id)!;
    }

    private findByOffer(offerId: number): [number, Purchase] {
        const found = [...this.purchases].find(([, { trade }]) => trade.tradeoffer_id === offerId);
        if (!found || found[1].trade.status !== SENT.status) throw csgRefusal(HttpStatus.BAD_REQUEST);
        return found;
    }

    private itemOf(lot: Lot): TradeWithdrawal["item"] {
        const item = {
            ...tradeWithdrawal().item,
            ...NOT_SENT_YET,
            ...lot.details,
            id: lot.depositId,
            market_name: lot.marketName,
            is_commodity: lot.commodity,
            suggested_price: (lot.suggestedCents / CENTS_PER_COIN) as DecimalCoins,
        };
        return JSON.parse(JSON.stringify(item));
    }

    private complete(id: number, message: string): void {
        const received = { completed_but_reversible_at: secondsOf(Date.now()) };
        const metadata = { ...this.purchaseOf(id).trade.metadata, ...received };
        this.report(id, { ...REVERSIBLE, status_message: message, metadata });
    }

    private deadline(): number {
        return secondsOf(Date.now() + SENDING_WINDOW_MS);
    }

    private report(id: number, change: Partial<TradeWithdrawal>): void {
        const purchase = this.purchaseOf(id);
        purchase.trade = { ...purchase.trade, ...change, updated_at: csgDate() };
        purchase.buyer.socket.receive("trade_status", [{ type: "withdrawal", data: purchase.trade }]);
    }
}
