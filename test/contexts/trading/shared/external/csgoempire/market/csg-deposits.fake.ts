// Docs: https://docs.csgoempire.com/reference/create-deposit.md, update-deposit-price.md, cancel-deposit.md,
// sell-now.md and mark-as-sent.md, checked 2026-12-25. Timings between statuses and the text of a cancel: production.
import type { CreateDeposit } from "@/contexts/trading/deposit/infrastructure/http/csgoempire/create-deposit";
import type { SellDepositNow } from "@/contexts/trading/deposit/infrastructure/http/csgoempire/sell-deposit-now";
import type { ActiveDeposit } from "@/contexts/trading/deposit/infrastructure/http/csgoempire/get-active-trades";
import { depositFailedFromDocs } from "@/contexts/trading/deposit/external/ws/csgoempire/__mocks__/deposit-failed.from-docs.mock";
import { sellNowSuccess } from "@/contexts/trading/deposit/external/http/csgoempire/__mocks__/deposit-writes.mock";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import type { CsgAccountFake } from "./csg-account.fake";
import { CANCELED_BY_SELLER } from "./__mocks__/csg-endings.mock";
import { csgRefusal } from "./__mocks__/csg-failures.mock";
import { AUCTION_MS, CsgSaleFake } from "./csg-sale.fake";
import { secondsOf } from "./csg-time.fake";

type Step = Parameters<CsgSaleFake["apply"]>[0];

const FIRST_DEPOSIT_ID = 81_000_001;
const DEPOSIT_ID_GAP = 10;
const TRACKING_MS = 3 * 60 * 60_000;
const CONFIRMING_MS = 3_000;
const OFFER_SEEN_MS = 7_000;
const LISTED = 2;
const SENDING = 3;
const SENT = 5;
const REVERSIBLE = 13;
const ACTIVE_STATUSES = [LISTED, SENDING, 4, SENT, REVERSIBLE];

export class CsgDepositsFake {
    static readonly PENALTY_DELAY_MS = 20_000;
    readonly markedAsSent: number[] = [];
    unacceptedEnding: "timed_out" | "penalized" = "timed_out";
    private readonly sales = new Map<number, CsgSaleFake>();

    list(seller: CsgAccountFake, { items }: CreateDeposit.Request): CreateDeposit.Response {
        const data = items.map((asked) => this.listItem(seller, asked));
        return { success: true, data };
    }

    changePrice(seller: CsgAccountFake, id: number, cents: number): { success: true } {
        const sale = this.saleFor(seller, id);
        this.refuseUnless(sale.status === LISTED && sale.bids === 0);
        sale.priceCents = cents;
        this.report(sale, sale.waitForBids());
        return { success: true };
    }

    cancel(seller: CsgAccountFake, id: number): { success: true } {
        const sale = this.saleFor(seller, id);
        this.refuseUnless(sale.status === LISTED && sale.bids === 0);
        this.report(sale, sale.end(8, CANCELED_BY_SELLER));
        return { success: true };
    }

    sellNow(seller: CsgAccountFake, id: number): SellDepositNow.Response {
        const sale = this.saleFor(seller, id);
        this.refuseUnless(sale.status === LISTED && sale.bids > 0 && sale.isAuction());
        this.sellTo(sale, sale.buyer!);
        const { auction_data } = sellNowSuccess;
        const known = { id, auction_highest_bid: sale.priceCents, auction_number_of_bids: sale.bids };
        return { success: true, auction_data: { ...auction_data, ...known } };
    }

    markSent(seller: CsgAccountFake, id: number): { success: true } {
        const sale = this.saleFor(seller, id);
        this.refuseUnless(sale.status === SENDING);
        this.markedAsSent.push(id);
        this.report(sale, sale.clickSend());
        setTimeout(() => this.seeOffer(sale), OFFER_SEEN_MS);
        return { success: true };
    }

    activeOf(seller: CsgAccountFake): ActiveDeposit[] {
        return [...this.sales.values()]
            .filter((sale) => sale.seller === seller && ACTIVE_STATUSES.includes(sale.status))
            .map((sale) => sale.active());
    }

    salesOf(seller: CsgAccountFake): CsgSaleFake[] {
        return [...this.sales.values()].filter((sale) => sale.seller === seller);
    }

    recommend(id: number, cents: number): void {
        this.saleOf(id).recommendedCents = cents;
    }

    buyerBids(id: number, buyer: CsgAccountFake, cents: number): void {
        const sale = this.saleOf(id);
        Object.assign(sale, { bids: sale.bids + 1, priceCents: cents, buyer });
        this.report(sale, sale.waitForBids());
    }

    buyerBuys(id: number, buyer: CsgAccountFake): void {
        this.sellTo(this.saleOf(id), buyer);
    }

    buyerReceives(id: number): void {
        const sale = this.saleOf(id);
        this.report(sale, sale.reachProtection());
        setTimeout(() => this.reportFrom(sale, REVERSIBLE, () => sale.pay()), sale.protectionEndsAt - Date.now());
    }

    buyerCancels(id: number): void {
        const sale = this.saleOf(id);
        this.report(sale, sale.end(8, "Canceled"));
    }

    buyerMissesDeadline(id: number): void {
        const sale = this.saleOf(id);
        this.report(sale, sale.penalizeBuyer());
    }

    supportCancels(id: number): void {
        const sale = this.saleOf(id);
        this.report(sale, sale.end(8, "Cancelled by admin.  Reason: Buyer did not accept in time."));
    }

    reverse(id: number): void {
        const sale = this.saleOf(id);
        this.report(sale, sale.end(14, "TradeReversed"));
    }

    private listItem(seller: CsgAccountFake, asked: CreateDeposit.Request["items"][number]) {
        const item = seller.items.find(({ id, asset_id }) =>
            "id" in asked ? id === asked.id : asset_id === asked.asset_id,
        );
        if (!item) throw csgRefusal(HttpStatus.BAD_REQUEST);
        const id = FIRST_DEPOSIT_ID + this.sales.size * DEPOSIT_ID_GAP;
        if (this.isListed(seller, item.id)) this.failDeposit(seller, item.id);
        else this.open(new CsgSaleFake(id, seller, item, asked.coin_value));
        const tracking = { tracking_code: `TRACKING${id}`, tracking_expires_at: secondsOf(Date.now() + TRACKING_MS) };
        return { item_id: item.id, asset_id: item.asset_id, ...tracking };
    }

    private isListed(seller: CsgAccountFake, itemId: number): boolean {
        return this.activeOf(seller).some(({ item_id }) => item_id === itemId);
    }

    private failDeposit(seller: CsgAccountFake, itemId: number): void {
        const [failure] = depositFailedFromDocs();
        const data = { ...failure.response.data, item_id: itemId };
        seller.socket.receive("deposit_failed", [{ response: { ...failure.response, data } }]);
    }

    private open(sale: CsgSaleFake): void {
        this.sales.set(sale.id, sale);
        this.report(sale, sale.waitForBids());
        if (sale.isAuction()) setTimeout(() => this.endAuction(sale), AUCTION_MS);
    }

    private endAuction(sale: CsgSaleFake): void {
        if (sale.status === LISTED && sale.buyer) this.sellTo(sale, sale.buyer);
    }

    private sellTo(sale: CsgSaleFake, buyer: CsgAccountFake): void {
        this.report(sale, sale.confirmBuyer(buyer));
        setTimeout(() => this.askToSend(sale), CONFIRMING_MS);
    }

    private askToSend(sale: CsgSaleFake): void {
        this.report(sale, sale.askToSend());
        this.expireFrom(sale, SENDING);
    }

    private seeOffer(sale: CsgSaleFake): void {
        if (sale.status !== SENDING) return;
        this.report(sale, sale.seeOffer());
        if (this.unacceptedEnding === "penalized") this.penalizeAfter(sale);
        else this.expireFrom(sale, SENT);
    }

    private penalizeAfter(sale: CsgSaleFake): void {
        const penalize = () => {
            if (sale.status === SENT) this.buyerMissesDeadline(sale.id);
        };
        setTimeout(penalize, sale.deadline - Date.now() + CsgDepositsFake.PENALTY_DELAY_MS);
    }

    private expireFrom(sale: CsgSaleFake, status: number): void {
        const expire = () => this.reportFrom(sale, status, () => sale.end(9, "Timed Out"));
        setTimeout(expire, sale.deadline - Date.now());
    }

    private reportFrom(sale: CsgSaleFake, status: number, step: () => Step): void {
        if (sale.status === status) this.report(sale, step());
    }

    private report(sale: CsgSaleFake, step: Step): void {
        sale.seller.socket.receive("trade_status", [{ type: "deposit", data: sale.apply(step) }]);
    }

    private saleOf(id: number): CsgSaleFake {
        const sale = this.sales.get(id);
        if (!sale) throw new Error(`No deposit ${id}`);
        return sale;
    }

    private saleFor(seller: CsgAccountFake, id: number): CsgSaleFake {
        const sale = this.salesOf(seller).find((known) => known.id === id || known.item.asset_id === id);
        if (!sale) throw csgRefusal(HttpStatus.BAD_REQUEST);
        return sale;
    }

    private refuseUnless(allowed: boolean): void {
        if (!allowed) throw csgRefusal(HttpStatus.BAD_REQUEST);
    }
}
