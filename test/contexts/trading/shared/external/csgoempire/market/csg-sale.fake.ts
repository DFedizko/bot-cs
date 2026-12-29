// Statuses 2, 4, 3, none, 5 and 13: shapes and timings of a real deposit. The other statuses follow
// https://docs.csgoempire.com/reference/get-active-trades.md, checked 2026-12-25; no real message shows their fields.
// A sale the buyer never accepted, 13 at its deadline and 8 once support cancels it: production, 2026-12-29.
// A listing has no status text in its live message and "Processing" in the active trades: production.
import type { DepositTradeStatusData } from "@/contexts/trading/deposit/infrastructure/ws/csgoempire/deposit-trade-status";
import type { ActiveDeposit } from "@/contexts/trading/deposit/infrastructure/http/csgoempire/get-active-trades";
import type { InventoryItem } from "@/contexts/trading/deposit/infrastructure/http/csgoempire/get-inventory";
import { activeDeposit } from "@/contexts/trading/deposit/external/http/csgoempire/__mocks__/active-trades.mock";
import type { CsgAccountFake } from "./csg-account.fake";
import { csgDate, secondsOf } from "./csg-time.fake";

type Metadata = NonNullable<DepositTradeStatusData["metadata"]>;
type Step = Pick<DepositTradeStatusData, "status" | "status_message"> & { metadata?: Metadata };

const SENT = 5;
const LISTED_TEXT = "Processing";
const CENTS_PER_COIN = 100;
const RECOMMENDED_CEILING = 1.06;
export const AUCTION_MS = 180_000;
const MARKET_CUT_CENTS = 1;
const PROTECTION_MS = 7 * 24 * 60 * 60_000;
const SENDING_WINDOW_MS = 12 * 60 * 60_000;

export class CsgSaleFake {
    readonly listedAt = Date.now();
    readonly offerId: number;
    bids = 0;
    priceCents: number;
    recommendedCents: number;
    buyer?: CsgAccountFake;
    deadline = Number.POSITIVE_INFINITY;
    protectionEndsAt = 0;
    creditedAt?: number;
    status = 2;
    private statusMessage?: string;
    private readonly metadata: Metadata = {};
    private updatedAt = Date.now();

    constructor(
        readonly id: number,
        readonly seller: CsgAccountFake,
        readonly item: InventoryItem,
        priceCents: number,
    ) {
        this.offerId = id + 1;
        this.priceCents = priceCents;
        this.recommendedCents = item.market_value;
    }

    isAuction(): boolean {
        return this.priceCents <= this.item.market_value * RECOMMENDED_CEILING;
    }

    waitForBids(): Step {
        return { status: 2, metadata: { auction_number_of_bids: this.bids, item_inspected: false } };
    }

    confirmBuyer(buyer: CsgAccountFake): Step {
        this.buyer = buyer;
        return { status: 4, status_message: "Confirming" };
    }

    askToSend(): Step {
        const { partner, trade_url } = this.buyerDetails();
        this.deadline = Date.now() + SENDING_WINDOW_MS;
        const item_validation = { numWrongItemDetections: 0, validItemDetected: false };
        const metadata = { trade_url, partner, expires_at: secondsOf(this.deadline), item_validation };
        return { status: 3, status_message: "Sending", metadata };
    }

    clickSend(): Step {
        return { metadata: { seller_clicked_send_at: secondsOf(Date.now()) } };
    }

    seeOffer(): Step {
        this.deadline = Date.now() + SENDING_WINDOW_MS;
        const item_validation = { validItemDetected: true, validatedAt: secondsOf(Date.now()) };
        const metadata = { item_validation, expires_at: secondsOf(this.deadline) };
        return { status: 5, status_message: "Sent", metadata };
    }

    reachProtection(): Step {
        this.protectionEndsAt = Date.now() + PROTECTION_MS;
        const metadata = {
            verified_as_accepted_by_automation: true,
            completed_but_reversible_at: secondsOf(Date.now()),
            trade_protection_end_at: secondsOf(this.protectionEndsAt),
            partial_payment: this.partialPayment(),
        };
        return { status: 13, status_message: "Completed But Reversible", metadata };
    }

    penalizeBuyer(): Step {
        const metadata = { verified_as_accepted_by_automation: false };
        return { status: 13, status_message: "The receiver was penalized on success trade.", metadata };
    }

    pay(): Step {
        this.creditedAt = Date.now();
        this.seller.balance += this.priceCents;
        return { status: 10, status_message: "Credited" };
    }

    end(status: 8 | 9 | 14, statusMessage: string): Step {
        return { status, status_message: statusMessage };
    }

    apply(step: Step): DepositTradeStatusData {
        this.status = step.status ?? this.status;
        this.statusMessage = step.status_message ?? this.statusMessage;
        this.updatedAt = Date.now();
        Object.assign(this.metadata, step.metadata);
        return { ...this.commonFields(), ...step, item: this.shortItem() };
    }

    active(): ActiveDeposit {
        const { id, market_name, market_value } = this.item;
        const example = activeDeposit();
        const suggested_price = market_value / CENTS_PER_COIN;
        const seen = { id, market_name, market_value, suggested_price, asset_id: this.item.asset_id };
        const item = { ...example.item, ...seen };
        const status_message = this.statusMessage ?? LISTED_TEXT;
        const known = { status_message, metadata: structuredClone(this.metadata), item };
        return { ...example, ...this.commonFields(), ...known, status: this.status } as ActiveDeposit;
    }

    private commonFields() {
        return {
            id: this.id,
            item_id: this.item.id,
            total_value: this.priceCents,
            suggested_price: this.recommendedCents,
            created_at: csgDate(this.listedAt),
            updated_at: csgDate(this.updatedAt),
            tradeoffer_id: this.buyer ? this.offerId : undefined,
        };
    }

    private shortItem(): DepositTradeStatusData["item"] {
        const { market_name, market_value, asset_id, wear } = this.item;
        const seen = this.status === SENT ? { wear: wear ?? undefined } : {};
        return { market_name, market_value: market_value / CENTS_PER_COIN, asset_id, ...seen };
    }

    private buyerDetails() {
        if (!this.buyer) throw new Error(`Deposit ${this.id} has no buyer`);
        return { partner: this.buyer.partner(), trade_url: this.buyer.tradeUrl };
    }

    private partialPayment(): NonNullable<Metadata["partial_payment"]> {
        const payment = { amount_coins: MARKET_CUT_CENTS, paid_at: null, blocked_at: csgDate(), unblocked_at: null };
        const payments = [{ type: "daily_rewards", amount_coins: MARKET_CUT_CENTS }];
        return { ...payment, unblocked_amount_coins: null, refunded_at: null, error: null, payments };
    }
}
