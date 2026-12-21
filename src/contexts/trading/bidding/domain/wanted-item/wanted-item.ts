import { AggregateRoot } from "@/packages/building-blocks/aggregate-root";
import { MarketHashName } from "@/contexts/shared-kernel/domain/market-hash-name";
import { BidCandidate, type CandidatePrimitives } from "./bid-candidate";
import type { MaxFor, MaxForPrimitives } from "./max-for/max-for";
import { MaxForFactory } from "./max-for/max-for.factory";
import { AccountId } from "@/contexts/shared-kernel/domain/account-id";
import { EmptyWantedItemChangesError } from "./errors/empty-wanted-item-changes.error";
import { AddedAt } from "./added-at";

export type CreateWantedItemProps = {
    accountId: number;
    name: string;
    maxFor: MaxForPrimitives;
    addedAt: number;
};

export type WantedItemPrimitives = Required<CreateWantedItemProps> & {
    enabled: boolean;
};

export type WantedItemChanges = {
    maxFor?: MaxForPrimitives;
};

export type BidDecision = {
    approved: boolean;
    skipped: boolean;
    maxPrice: number;
    failures: string[];
};

export class WantedItem extends AggregateRoot<MarketHashName> {
    static readonly DISABLED_FAILURE = "Disabled";
    private enabled = true;

    private constructor(
        id: MarketHashName,
        private readonly accountId: AccountId,
        private maxFor: MaxFor,
        private readonly addedAt: AddedAt,
    ) {
        super(id);
    }

    static create(props: CreateWantedItemProps): WantedItem {
        return new WantedItem(
            new MarketHashName(props.name),
            new AccountId(props.accountId),
            MaxForFactory.create(props.maxFor),
            new AddedAt(props.addedAt),
        );
    }

    static fromPrimitives({ enabled, ...props }: WantedItemPrimitives): WantedItem {
        const wantedItem = WantedItem.create(props);
        wantedItem.enabled = enabled;
        return wantedItem;
    }

    toPrimitives(): WantedItemPrimitives {
        return {
            accountId: this.getAccountId(),
            name: this.getName(),
            maxFor: this.getMaxFor(),
            enabled: this.enabled,
            addedAt: this.addedAt.getValue(),
        };
    }

    edit(changes: WantedItemChanges): void {
        this.rejectEmptyChanges(changes);
        this.maxFor = this.parseMaxFor(changes.maxFor);
    }

    enable(): void {
        this.enabled = true;
    }

    disable(): void {
        this.enabled = false;
    }

    isEnabled(): boolean {
        return this.enabled;
    }

    evaluate(candidateProps: CandidatePrimitives): BidDecision {
        const candidate = new BidCandidate(candidateProps);
        const maxPrice = this.maxFor.maxPriceFor(candidate).getAmount();
        const failures = this.findFailures(candidate);
        return { approved: !failures.length, skipped: !this.enabled, maxPrice, failures };
    }

    getId(): string {
        return this.getName();
    }

    getAccountId(): number {
        return this.accountId.getValue();
    }

    getMaxFor(): MaxForPrimitives {
        return this.maxFor.toPrimitives();
    }

    getName(): string {
        return this.id.getValue();
    }

    private findFailures(candidate: BidCandidate): string[] {
        if (!this.enabled) return [WantedItem.DISABLED_FAILURE];
        return this.findPriceFailures(candidate);
    }

    private findPriceFailures(candidate: BidCandidate): string[] {
        return this.maxFor.isSatisfiedBy(candidate) ? [] : [this.maxFor.describe()];
    }

    private rejectEmptyChanges({ maxFor }: WantedItemChanges): void {
        if (maxFor === undefined) throw new EmptyWantedItemChangesError();
    }

    private parseMaxFor(maxFor?: MaxForPrimitives): MaxFor {
        return maxFor === undefined ? this.maxFor : MaxForFactory.create(maxFor);
    }
}
