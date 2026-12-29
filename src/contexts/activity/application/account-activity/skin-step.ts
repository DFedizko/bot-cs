export type SkinStage = "bidding" | "receiving" | "selling";
export type AuctionEnding = "won" | "lost" | "left" | "not_joined";
export type BiddingStep = "approved" | "bid_placed" | "bid_refused" | "leading" | "outbid" | AuctionEnding;
export type PurchaseStep =
    | "bought"
    | "awaiting_offer"
    | "offer_accepted"
    | "delivery_failed"
    | "purchase_disputed"
    | "purchase_cancelled"
    | "received";
export type SaleStep =
    | "listed"
    | "buyer_found"
    | "sale_offer_cancelled"
    | "sale_offer_sent"
    | "sale_accepted"
    | "held"
    | "listing_cancelled"
    | "sale_disputed"
    | "sale_reversed"
    | "credited";
export type TradeStepName = PurchaseStep | SaleStep;
export type StepName = BiddingStep | TradeStepName;

export class SkinStep {
    private static readonly STAGES: readonly SkinStage[] = ["bidding", "receiving", "selling"];
    private static readonly IN_ORDER: Readonly<Record<SkinStage, readonly StepName[]>> = {
        bidding: ["approved", "bid_placed", "bid_refused", "leading", "outbid", "lost", "left", "not_joined"],
        receiving: [
            "won",
            "bought",
            "awaiting_offer",
            "offer_accepted",
            "delivery_failed",
            "purchase_disputed",
            "purchase_cancelled",
            "received",
        ],
        selling: [
            "listed",
            "buyer_found",
            "sale_offer_cancelled",
            "sale_offer_sent",
            "sale_accepted",
            "held",
            "listing_cancelled",
            "sale_disputed",
            "sale_reversed",
            "credited",
        ],
    };
    private static readonly SALE_STARTS: readonly StepName[] = ["listed", "buyer_found"];
    private static readonly SALE_RETURNS: readonly StepName[] = [...SkinStep.SALE_STARTS, "sale_offer_cancelled"];
    private static readonly ENDINGS: readonly StepName[] = [
        "lost",
        "left",
        "not_joined",
        "received",
        "delivery_failed",
        "purchase_disputed",
        "purchase_cancelled",
        "listing_cancelled",
        "sale_disputed",
        "sale_reversed",
        "credited",
    ];
    readonly stage: SkinStage;

    constructor(
        readonly name: StepName,
        readonly at: number,
    ) {
        this.stage = SkinStep.STAGES.find((stage) => SkinStep.IN_ORDER[stage].includes(name)) ?? "bidding";
    }

    isEnding(): boolean {
        return SkinStep.ENDINGS.includes(this.name);
    }

    isOfEarlierStageThan(other: SkinStep): boolean {
        return this.stageOrder() < other.stageOrder();
    }

    follows(current: SkinStep): boolean {
        if (this.stage !== current.stage) return current.isOfEarlierStageThan(this);
        if (this.stage === "bidding") return this.at >= current.at;
        return this.order() >= current.order() || (this.returnsToAnEarlierStep() && this.at > current.at);
    }

    isLateAfter(ending: SkinStep): boolean {
        if (this.stage !== ending.stage) return this.isOfEarlierStageThan(ending);
        const isSoldAgain = SkinStep.SALE_STARTS.includes(this.name) && this.at > ending.at;
        return !this.isEnding() && !isSoldAgain;
    }

    renamed(name: StepName): SkinStep {
        return new SkinStep(name, this.at);
    }

    private returnsToAnEarlierStep(): boolean {
        return SkinStep.SALE_RETURNS.includes(this.name);
    }

    private stageOrder(): number {
        return SkinStep.STAGES.indexOf(this.stage);
    }

    private order(): number {
        return SkinStep.IN_ORDER[this.stage].indexOf(this.name);
    }
}
