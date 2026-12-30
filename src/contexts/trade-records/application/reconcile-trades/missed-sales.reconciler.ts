import type { Command } from "@/packages/building-blocks/command";
import type { TradeRecordStatus } from "../../domain/trade-record/trade-record-status";
import { RecordListingCommand } from "../record-listing/record-listing.command";
import type { TradeRecordRepository } from "../trade-record.repository";
import type { ActiveSale } from "./active-trades.gateway";
import type { FactQueue } from "./fact-queue";
import type { MissingSaleFacts } from "./missing-sale-facts";
import type { OpenSalesDao } from "./open-sales.dao";
import { TradesReconciler } from "./trades.reconciler";

type Records = TradeRecordRepository.FindByDepositId & TradeRecordRepository.FindByAssetId;

export class MissedSalesReconciler {
    constructor(
        private readonly records: Records,
        private readonly openSales: OpenSalesDao,
        private readonly facts: Pick<MissingSaleFacts, "ofOpen">,
        private readonly queue: FactQueue,
    ) {}

    async reconcile(accountId: number, active: ActiveSale[]): Promise<void> {
        await this.repairOpen(accountId, new Map(active.map(({ depositId, status }) => [depositId, status])));
        await this.record(await this.missingListings(accountId, active));
    }

    private async repairOpen(accountId: number, statuses: Map<number, TradeRecordStatus>): Promise<void> {
        const open = await this.openSales.findOpen(accountId);
        const behind = open.filter(({ depositId, status }) => statuses.get(depositId) !== status);
        await behind.reduce<Promise<void>>(async (previous, { depositId }) => {
            await previous;
            await this.record(await this.facts.ofOpen(depositId));
        }, Promise.resolve());
    }

    private async missingListings(accountId: number, active: ActiveSale[]): Promise<Command[]> {
        const listings = await Promise.all(
            active.map(async (sale) => ((await this.isKnown(sale)) ? [] : [this.listingOf(accountId, sale)])),
        );
        return listings.flat();
    }

    private async isKnown({ depositId, assetId, listedAt }: ActiveSale): Promise<boolean> {
        if (await this.records.findByDepositId(depositId)) return true;
        const lastListedAt = (await this.records.findByAssetId(assetId))?.toPrimitives().listedAt ?? null;
        return lastListedAt !== null && lastListedAt >= listedAt;
    }

    private listingOf(accountId: number, sale: ActiveSale): Command {
        const { depositId, assetId, marketHashName, priceCents, listedReferenceCents, listedAt } = sale;
        return new RecordListingCommand({
            accountId,
            depositId,
            assetId,
            marketHashName,
            listedCents: priceCents,
            listedReferenceCents,
            at: listedAt,
        });
    }

    private async record(commands: Command[]): Promise<void> {
        commands.forEach((command) => this.queue.enqueue({ eventName: TradesReconciler.FACT_SOURCE, command }));
        await this.queue.whenIdle(TradesReconciler.FACT_SOURCE);
    }
}
