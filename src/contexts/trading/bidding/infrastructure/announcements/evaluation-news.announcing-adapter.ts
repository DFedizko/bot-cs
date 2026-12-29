import { ItemJudgedEvent } from "@/contexts/shared-kernel/events/item-judged.event";
import { ItemsSeenEvent } from "@/contexts/shared-kernel/events/items-seen.event";
import type { Clock } from "@/packages/application/clock";
import type { Timer } from "@/packages/infrastructure/deferred-command/timer";
import type { Announcer } from "../../application/announcer";
import type { EvaluateItemCommand } from "../../application/evaluate-item/evaluate-item.command";
import type { EvaluationNews, ItemJudgement } from "../../application/evaluate-item/evaluation-news";

type Seen = { count: number; latestName: string };

export class EvaluationNewsAnnouncingAdapter implements EvaluationNews {
    private static readonly BETWEEN_SUMMARIES_MS = 1_000;
    private seen = new Map<number, Seen>();

    constructor(
        private readonly announcer: Announcer,
        private readonly timer: Timer,
        private readonly clock: Clock,
    ) {}

    unwanted({ accountId, itemName }: EvaluateItemCommand): void {
        if (this.seen.size === 0)
            this.timer.defer(() => this.summarize(), EvaluationNewsAnnouncingAdapter.BETWEEN_SUMMARIES_MS);
        const count = (this.seen.get(accountId)?.count ?? 0) + 1;
        this.seen.set(accountId, { count, latestName: itemName });
    }

    judged(item: EvaluateItemCommand, { verdict, maxPrice, maxFor }: ItemJudgement): void {
        this.announcer.announce(
            new ItemJudgedEvent({
                accountId: item.accountId,
                itemId: item.itemId,
                at: this.clock.now(),
                verdict,
                itemName: item.itemName,
                priceCents: item.price,
                recommendedPriceCents: item.referencePrice || null,
                maxCents: maxPrice,
                rule: maxFor,
                isAuction: item.inAuction,
                endsAt: item.endsAt ?? null,
                details: item.details ?? null,
                seller: item.seller ?? null,
            }),
        );
    }

    private summarize(): void {
        const at = this.clock.now();
        this.seen.forEach((seen, accountId) => this.announcer.announce(new ItemsSeenEvent({ accountId, ...seen, at })));
        this.seen = new Map();
    }
}
