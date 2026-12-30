import type { Logger } from "@/packages/application/logger";
import type { BiddingPauseRepository } from "../bidding-pause.repository";
import type { WantedItemRepository } from "../wanted-item.repository";
import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { EvaluateItemCommand } from "./evaluate-item.command";
import type { EventBus } from "@/packages/application/event-bus";
import { ItemApprovedInAuctionEvent } from "./item-approved-in-auction.event";
import { ItemApprovedOffAuctionEvent } from "./item-approved-off-auction.event";
import { AccountId } from "@/contexts/shared-kernel/domain/account-id";
import { MarketHashName } from "@/contexts/shared-kernel/domain/market-hash-name";
import type { ItemVerdict } from "@/contexts/shared-kernel/events/item-judged.event";
import type { EvaluationNews } from "./evaluation-news";
import type { EvaluationTally } from "./evaluation-tally";
import type { AuctionJournal } from "../auction-journal";
import { BIDDING_LOG_EVENTS } from "../bidding.log-events";
import type { BidDecision, WantedItem } from "../../domain/wanted-item/wanted-item";

export class EvaluateItemCommandHandler implements CommandHandler<EvaluateItemCommand> {
    constructor(
        private readonly pauses: BiddingPauseRepository.FindByAccountId,
        private readonly wantedItemRepository: WantedItemRepository.FindByName,
        private readonly logger: Logger,
        private readonly eventBus: EventBus,
        private readonly tally: EvaluationTally,
        private readonly journal: AuctionJournal,
        private readonly news: EvaluationNews,
    ) {}

    subscribedTo(): string {
        return EvaluateItemCommand.COMMAND_NAME;
    }

    async handle(command: EvaluateItemCommand): Promise<void> {
        const { accountId, itemName, aboveRecommendedPercentage, price, referencePrice } = command;
        const id = new AccountId(accountId);
        if (this.pauses.findByAccountId(id).isActive()) return this.tally.record("paused");
        const wantedItem = await this.wantedItemRepository.findByName(id, new MarketHashName(itemName));
        if (!wantedItem) return this.passBy(command);
        const decision = wantedItem.evaluate({ value: price, referencePrice, aboveRecommendedPercentage });
        this.tell(command, wantedItem, decision);
        if (decision.skipped) return this.logSkip(itemName, decision.failures);
        if (!decision.approved) return this.logRejection(command, decision);
        this.logApproval(command, decision);
        await this.eventBus.publish([this.approvalOf(command, decision)]);
    }

    private passBy(command: EvaluateItemCommand): void {
        this.tally.record("unwanted");
        this.news.unwanted(command);
    }

    private tell(command: EvaluateItemCommand, wantedItem: WantedItem, decision: BidDecision): void {
        const { maxPrice } = decision;
        this.news.judged(command, { verdict: this.verdictOf(decision), maxPrice, maxFor: wantedItem.getMaxFor() });
    }

    private verdictOf({ skipped, approved }: BidDecision): ItemVerdict {
        if (skipped) return "skipped";
        return approved ? "approved" : "rejected";
    }

    private logSkip(itemName: string, failures: string[]): void {
        this.tally.record("skipped");
        this.logger.debug(BIDDING_LOG_EVENTS.ITEM_SKIPPED, { itemName, failures });
    }

    private logRejection(command: EvaluateItemCommand, decision: BidDecision): void {
        this.tally.record("rejected", decision.failures);
        this.logger.debug(BIDDING_LOG_EVENTS.ITEM_REJECTED, {
            ...this.pricesOf(command, decision),
            failures: decision.failures,
        });
    }

    private logApproval(command: EvaluateItemCommand, decision: BidDecision): void {
        this.tally.record("approved");
        this.logger.info(BIDDING_LOG_EVENTS.ITEM_APPROVED, {
            ...this.pricesOf(command, decision),
            inAuction: command.inAuction,
        });
        if (command.inAuction) this.openJournal(command, decision.maxPrice);
    }

    private pricesOf(command: EvaluateItemCommand, decision: BidDecision) {
        return {
            itemName: command.itemName,
            price: command.price,
            referencePrice: command.referencePrice,
            aboveRecommendedPercentage: command.aboveRecommendedPercentage,
            maxPrice: decision.maxPrice,
        };
    }

    private openJournal({ itemId, accountId, itemName }: EvaluateItemCommand, maxBid: number): void {
        this.journal.approved({ auctionId: itemId, accountId, itemName, maxBid });
    }

    private approvalOf(command: EvaluateItemCommand, decision: BidDecision) {
        const { itemId, accountId, price, inAuction, endsAt } = command;
        if (!inAuction) return new ItemApprovedOffAuctionEvent({ itemId, accountId, value: price });
        return new ItemApprovedInAuctionEvent({
            auctionId: itemId,
            accountId,
            value: price,
            maxPrice: decision.maxPrice,
            endsAt,
        });
    }
}
