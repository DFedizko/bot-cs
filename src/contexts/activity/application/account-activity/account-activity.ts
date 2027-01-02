import type { ItemDetails } from "@/contexts/shared-kernel/events/item-details";
import { BoundedMap } from "./bounded-map";
import { CheckedItems, type CheckedMinute } from "./checked-items";
import { DetailsFiller } from "./details-filler";
import { FinishedSkins, type FinishedSkin } from "./finished-skins";
import { KnownFacts } from "./known-facts";
import { Outcomes, type Outcome } from "./outcomes";
import { PurchaseAliases } from "./purchase-aliases";
import { SkinCard, type ItemIdentity, type SkinInProgress } from "./skin-card";
import { SkinStep, type TradeStepName } from "./skin-step";

export type Connection = { isConnected: boolean; since: number; attempt: number | null };
export type BiddingState = { paused: boolean; since: number | null };
export type TradeStep = ItemIdentity & {
    step: TradeStepName;
    at: number;
    priceCents: number | null;
    profitCents: number | null;
    until: number | null;
};
export type PastTradeStep = TradeStep & { factKey: string; details: ItemDetails | null };
type Ending = Pick<FinishedSkin, "priceCents" | "profitCents">;

export type AccountActivityPrimitives = {
    connection: Connection | null;
    bidding: BiddingState;
    skins: readonly SkinInProgress[];
    finished: readonly FinishedSkin[];
    outcomes: readonly Outcome[];
    checked: readonly CheckedMinute[];
    lastMatchAt: number | null;
};

export class AccountActivity {
    private static readonly MAX_CARDS = 100;
    private static readonly MAX_LIVE_FACTS = 10_000;
    private static readonly MAX_PAST_FACTS = 2_000;
    private static readonly MAX_ENDED_TRADES = 2_000;
    private static readonly PROOFS_OF_PURCHASE: readonly TradeStepName[] = ["bought", "awaiting_offer", "received"];
    readonly checkedItems = new CheckedItems();
    readonly outcomes = new Outcomes();
    private readonly cards = new BoundedMap<SkinCard>(AccountActivity.MAX_CARDS);
    private readonly finished = new FinishedSkins();
    private readonly aliases = new PurchaseAliases();
    private readonly liveFacts = new KnownFacts(AccountActivity.MAX_LIVE_FACTS);
    private readonly pastFacts = new KnownFacts(AccountActivity.MAX_PAST_FACTS);
    private readonly endedTrades = new KnownFacts(AccountActivity.MAX_ENDED_TRADES);
    private connection: Connection | null = null;
    private bidding: BiddingState = { paused: false, since: null };
    private lastMatchAt: number | null = null;

    hasTold(factKey: string): boolean {
        return this.liveFacts.has(factKey);
    }

    noteTold(factKey: string): void {
        this.liveFacts.add(factKey);
    }

    identify({ itemId, itemName }: ItemIdentity, alias?: string): ItemIdentity {
        if (alias !== undefined) this.linkPurchase(alias, itemId);
        const knownId = this.aliases.resolve(itemId);
        const known = this.cards.get(knownId) ?? this.finished.find(knownId);
        return { itemId: knownId, itemName: itemName ?? known?.itemName ?? null };
    }

    advance({ itemId, itemName }: ItemIdentity, step: SkinStep): SkinCard | undefined {
        const known = this.cards.get(itemId);
        if (!known && this.finished.hasEndedBefore(step, itemId)) return undefined;
        const card = known ?? new SkinCard({ itemId, itemName }, step);
        card.moveTo(step, itemName);
        card.learn(this.finished.find(itemId)?.details ?? null);
        this.finished.remove(itemId);
        this.cards.set(itemId, card);
        return card;
    }

    finish(item: ItemIdentity, step: SkinStep, { priceCents, profitCents }: Ending): boolean {
        const card = this.cards.get(item.itemId);
        if (card ? card.isPast(step) : this.finished.hasEndedBefore(step, item.itemId)) return false;
        const known = card?.toPrimitives();
        const earlier = this.finished.find(item.itemId);
        this.cards.delete(item.itemId);
        this.finished.put({
            itemId: item.itemId,
            itemName: known?.itemName ?? earlier?.itemName ?? item.itemName,
            details: DetailsFiller.fill(known?.details ?? null, earlier?.details),
            result: step.name,
            priceCents: priceCents ?? known?.priceCents ?? earlier?.priceCents ?? null,
            profitCents,
            endedAt: step.at,
        });
        return true;
    }

    takeTradeStep(trade: TradeStep): void {
        this.applyTradeStep(trade);
        if (new SkinStep(trade.step, trade.at).isEnding()) this.endedTrades.add(trade.itemId);
    }

    recallTrades(history: readonly PastTradeStep[]): void {
        history.filter((past) => this.isNews(past)).forEach((past) => this.recallStep(past));
        history.forEach((past) => this.recallDetails(past));
    }

    changeConnection(isConnected: boolean, attempt: number | null, at: number): void {
        const isSame = this.connection?.isConnected === isConnected;
        this.connection = { isConnected, attempt, since: isSame ? (this.connection?.since ?? at) : at };
    }

    changePause(bidding: BiddingState): void {
        this.bidding = bidding;
    }

    noteMatch(at: number): void {
        this.lastMatchAt = Math.max(at, this.lastMatchAt ?? at);
    }

    dropAbandonedCards(now: number): void {
        const abandoned = [...this.cards].filter(([, card]) => card.isAbandoned(now));
        abandoned.forEach(([itemId]) => this.cards.delete(itemId));
    }

    toPrimitives(now: number): AccountActivityPrimitives {
        const current = [...this.cards.values()].filter((card) => !card.isAbandoned(now));
        return {
            connection: this.connection,
            bidding: this.bidding,
            skins: current.map((card) => card.toPrimitives()),
            finished: this.finished.toPrimitives(),
            outcomes: this.outcomes.toPrimitives(),
            checked: this.checkedItems.toPrimitives(),
            lastMatchAt: this.lastMatchAt,
        };
    }

    private linkPurchase(alias: string, itemId: string): void {
        if (this.isShown(alias) && !this.isShown(itemId)) this.aliases.link(itemId, alias);
        else this.aliases.link(alias, itemId);
    }

    private isShown(itemId: string): boolean {
        return this.cards.has(itemId) || this.finished.find(itemId) !== undefined;
    }

    private applyTradeStep({ step: name, at, priceCents, profitCents, until, ...item }: TradeStep): void {
        const step = new SkinStep(name, at);
        if (step.isEnding()) this.finish(item, step, { priceCents, profitCents });
        else this.advance(item, step)?.agree({ priceCents, until });
        if (name === "credited") this.outcomes.note({ itemId: item.itemId, result: "sold", at });
        if (AccountActivity.PROOFS_OF_PURCHASE.includes(name))
            this.outcomes.note({ itemId: item.itemId, result: "won", at });
    }

    private isNews({ factKey, itemId, step, at, profitCents }: PastTradeStep): boolean {
        if (this.pastFacts.has(factKey)) return false;
        const knownId = this.aliases.resolve(itemId);
        if (this.liveFacts.has(factKey)) return profitCents !== null || this.isUnnamedEnding(knownId, step);
        return new SkinStep(step, at).isEnding() || !this.endedTrades.has(knownId);
    }

    private isUnnamedEnding(itemId: string, step: TradeStepName): boolean {
        const known = this.finished.find(itemId);
        return known?.itemName === null && known.result === step;
    }

    private recallStep(past: PastTradeStep): void {
        this.pastFacts.add(past.factKey);
        this.applyTradeStep({ ...past, ...this.identify(past) });
    }

    private recallDetails({ itemId, details }: PastTradeStep): void {
        const knownId = this.aliases.resolve(itemId);
        this.cards.get(knownId)?.learn(details);
        this.finished.learn(knownId, details);
    }
}
