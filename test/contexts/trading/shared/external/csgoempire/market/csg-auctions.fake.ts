// Docs: https://docs.csgoempire.com/reference/place-bid.md, create-withdrawal.md, get-active-auctions.md and
// websocket-events.md, checked 2026-12-25. Refusals and timings: production.
import type { TradeWithdrawalItem } from "@/contexts/delivery/infrastructure/http/csgoempire/types/trade-withdrawal";
import type { PlaceBid } from "@/contexts/trading/bidding/infrastructure/http/csgoempire/place-bid";
import type { ActiveAuction } from "@/contexts/trading/bidding/infrastructure/http/csgoempire/get-active-auctions";
import type { NewItem } from "@/contexts/trading/shared/infrastructure/csgoempire/ws-events/new-item";
import { auctions } from "@/contexts/trading/bidding/external/http/csgoempire/__mocks__/auctions.mock";
import { invoice } from "@/contexts/trading/bidding/external/http/csgoempire/__mocks__/place-bid.mock";
import { newItem } from "@/contexts/trading/bidding/infrastructure/controllers/__mocks__/new-item.mock";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import type { CsgAccountFake } from "./csg-account.fake";
import { csgRefusal, GONE } from "./__mocks__/csg-failures.mock";
import { secondsOf } from "./csg-time.fake";
import {
    auctionFinished,
    bidAlreadyPlaced,
    buyingRestricted,
    itemUnavailable,
    type AuctionData,
    type LateBidEnding,
} from "./__mocks__/csg-refusals.mock";

export type Lot = {
    depositId: number;
    marketName: string;
    assetId: string;
    commodity: boolean;
    priceCents: number;
    suggestedCents: number;
    sellerSteamId: string;
    endsAt: number | null;
    details?: Partial<TradeWithdrawalItem>;
};
type OpenLot = Lot & { highestBid: number | null; leader: CsgAccountFake | null; bids: number };
type Announce = (event: string, payload: unknown) => void;
type Sell = (buyer: CsgAccountFake, lot: Lot, cents: number) => { id: number; tradeoffer_id: number };

const RIVAL_ID = 777_001;
const MINIMUM_INCREMENT = 1;
const INCREMENT_RATE = 0.01;
const PERCENT = 100;
const ITEM_DELETED_AFTER_MS = 3_000;
const PURCHASE_APPEARS_MS = 132_000;

export class CsgAuctionsFake {
    purchaseAppearsMs = PURCHASE_APPEARS_MS;
    lateBidEnding: LateBidEnding = 2;
    private readonly lots = new Map<number, OpenLot>();
    private readonly bidders = new Map<number, Set<CsgAccountFake>>();

    constructor(
        private readonly announce: Announce,
        private readonly sell: Sell,
    ) {}

    list(lot: Lot): void {
        this.lots.set(lot.depositId, { ...lot, highestBid: null, leader: null, bids: 0 });
        this.bidders.set(lot.depositId, new Set());
        if (lot.endsAt !== null) setTimeout(() => this.close(lot.depositId), lot.endsAt - Date.now());
        this.announce("new_item", [this.newItemOf(this.lotOf(lot.depositId))]);
    }

    rivalBids(depositId: number, cents = this.nextBidOn(this.lotOf(depositId))): void {
        this.applyBid(this.lotOf(depositId), null, cents);
    }

    rivalBuys(depositId: number): void {
        this.remove(depositId);
    }

    bidOf(depositId: number): { cents: number | null; bidderId: number | null } {
        const { highestBid, leader } = this.lotOf(depositId);
        return { cents: highestBid, bidderId: leader?.id ?? null };
    }

    activeOf(account: CsgAccountFake): ActiveAuction[] {
        return [...this.lots.values()]
            .filter((lot) => this.isLive(lot) && this.bidders.get(lot.depositId)?.has(account))
            .map((lot) => this.activeAuctionOf(lot));
    }

    placeBid(account: CsgAccountFake, depositId: number, cents: number): PlaceBid.Response {
        const lot = this.lots.get(depositId);
        if (!lot) throw csgRefusal(HttpStatus.BAD_REQUEST);
        this.refuseRestricted(account, lot);
        if (!this.isLive(lot)) throw csgRefusal(GONE, auctionFinished());
        const nextBid = this.nextBidOn(lot);
        if (lot.highestBid !== null && cents < nextBid)
            throw csgRefusal(HttpStatus.BAD_REQUEST, bidAlreadyPlaced(nextBid, this.lateBidEnding));
        if (cents !== nextBid) throw csgRefusal(HttpStatus.BAD_REQUEST);
        this.bidders.get(depositId)?.add(account);
        this.applyBid(lot, account, cents);
        return this.bidPlaced(account, lot, cents);
    }

    withdraw(account: CsgAccountFake, depositId: number, cents: number) {
        const lot = this.lots.get(depositId);
        if (lot) this.refuseRestricted(account, lot);
        if (!lot) throw csgRefusal(GONE, itemUnavailable());
        if (this.isLive(lot)) throw csgRefusal(HttpStatus.BAD_REQUEST);
        account.balance -= cents;
        this.remove(depositId);
        return { success: true, data: this.sell(account, lot, cents) };
    }

    private remove(depositId: number): void {
        this.lots.delete(depositId);
        this.announce("deleted_item", [depositId]);
    }

    private lotOf(depositId: number): OpenLot {
        const lot = this.lots.get(depositId);
        if (!lot) throw new Error(`No item ${depositId} for sale`);
        return lot;
    }

    private isLive({ endsAt }: Lot): boolean {
        return endsAt !== null && Date.now() < endsAt;
    }

    private refuseRestricted(account: CsgAccountFake, lot: OpenLot): void {
        const left = account.restrictionLeftMs();
        if (left > 0) throw csgRefusal(HttpStatus.BAD_REQUEST, buyingRestricted(left, this.auctionDataOf(lot)));
    }

    private nextBidOn({ highestBid, priceCents }: OpenLot): number {
        if (highestBid === null) return priceCents;
        return highestBid + Math.max(MINIMUM_INCREMENT, Math.round(highestBid * INCREMENT_RATE));
    }

    private applyBid(lot: OpenLot, bidder: CsgAccountFake | null, cents: number): void {
        if (lot.leader) lot.leader.balance += lot.highestBid ?? 0;
        if (bidder) bidder.balance -= cents;
        Object.assign(lot, { highestBid: cents, leader: bidder, bids: lot.bids + 1 });
        this.announce("auction_update", [this.auctionDataOf(lot)]);
    }

    private close(depositId: number): void {
        const { leader, highestBid, ...lot } = this.lotOf(depositId);
        if (highestBid === null) return;
        setTimeout(() => this.announce("deleted_item", [depositId]), ITEM_DELETED_AFTER_MS);
        if (leader) setTimeout(() => this.sell(leader, lot, highestBid), this.purchaseAppearsMs);
    }

    private aboveRecommended({ highestBid, priceCents, suggestedCents }: OpenLot): number {
        const above = ((highestBid ?? priceCents) - suggestedCents) / suggestedCents;
        return Math.round(above * PERCENT * PERCENT) / PERCENT;
    }

    private auctionDataOf(lot: OpenLot): AuctionData {
        return {
            id: lot.depositId,
            above_recommended_price: this.aboveRecommended(lot),
            auction_highest_bid: lot.highestBid,
            auction_highest_bidder: lot.highestBid === null ? null : (lot.leader?.id ?? RIVAL_ID),
            auction_number_of_bids: lot.bids,
            auction_ends_at: lot.endsAt === null ? null : secondsOf(lot.endsAt),
        };
    }

    private newItemOf(lot: OpenLot): NewItem[number] {
        return {
            ...newItem[0],
            ...this.auctionDataOf(lot),
            market_name: lot.marketName,
            market_value: lot.priceCents,
            purchase_price: lot.priceCents,
            suggested_price: lot.suggestedCents,
            is_commodity: lot.commodity,
            published_at: new Date().toISOString(),
        };
    }

    private activeAuctionOf(lot: OpenLot): ActiveAuction {
        const known = { market_name: lot.marketName, market_value: lot.priceCents, is_commodity: lot.commodity };
        return { ...auctions.active_auctions[0], ...known, ...this.auctionDataOf(lot) } as ActiveAuction;
    }

    private bidPlaced(account: CsgAccountFake, lot: OpenLot, cents: number): PlaceBid.Response {
        const metadata = { deposit_id: lot.depositId };
        return {
            success: true,
            auction_data: this.auctionDataOf(lot) as PlaceBid.Response["auction_data"],
            invoice: { ...invoice, user_id: account.id, amount_coins: cents, metadata },
        };
    }
}
