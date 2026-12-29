import type { ItemDetails, SellerRecord } from "@/contexts/shared-kernel/events/item-details";
import type { ItemVerdict } from "@/contexts/shared-kernel/events/item-judged.event";
import type { MaxRule } from "../account-activity/skin-card";
import { ActivityCommand, type ActivityCommandProps } from "../activity.command";

export type RecordDecisionProps = ActivityCommandProps & {
    itemId: string;
    itemName: string;
    verdict: ItemVerdict;
    priceCents: number;
    recommendedPriceCents: number | null;
    maxCents: number;
    rule: MaxRule;
    isAuction: boolean;
    endsAt: number | null;
    details: ItemDetails | null;
    seller: SellerRecord | null;
};

export class RecordDecisionCommand extends ActivityCommand {
    static override readonly COMMAND_NAME = "activity_record_decision";
    readonly itemId: string;
    readonly itemName: string;
    readonly verdict: ItemVerdict;
    readonly priceCents: number;
    readonly recommendedPriceCents: number | null;
    readonly maxCents: number;
    readonly rule: MaxRule;
    readonly isAuction: boolean;
    readonly endsAt: number | null;
    readonly details: ItemDetails | null;
    readonly seller: SellerRecord | null;

    constructor(props: RecordDecisionProps) {
        super(props);
        this.itemId = props.itemId;
        this.itemName = props.itemName;
        this.verdict = props.verdict;
        this.priceCents = props.priceCents;
        this.recommendedPriceCents = props.recommendedPriceCents;
        this.maxCents = props.maxCents;
        this.rule = props.rule;
        this.isAuction = props.isAuction;
        this.endsAt = props.endsAt;
        this.details = props.details;
        this.seller = props.seller;
    }
}
