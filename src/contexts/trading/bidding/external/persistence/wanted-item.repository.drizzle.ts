import { and, eq } from "drizzle-orm";
import type { Clock } from "@/packages/application/clock";
import type { DrizzleDatabase } from "@/packages/external/database/drizzle-database";
import type { AccountId } from "@/contexts/shared-kernel/domain/account-id";
import type { MarketHashName } from "@/contexts/shared-kernel/domain/market-hash-name";
import type { WantedItem } from "../../domain/wanted-item/wanted-item";
import type { WantedItemRepository } from "../../application/wanted-item.repository";
import { WantedItemMapper } from "../../infrastructure/persistence/wanted-item.mapper";
import { biddingWantedItems } from "./wanted-items.schema";

export class WantedItemRepositoryDrizzle
    implements
        WantedItemRepository.FindByName,
        WantedItemRepository.FindAll,
        WantedItemRepository.Save,
        WantedItemRepository.Remove
{
    constructor(
        private readonly database: DrizzleDatabase,
        private readonly clock: Clock,
    ) {}

    async findByName(accountId: AccountId, name: MarketHashName): Promise<WantedItem | undefined> {
        const row = this.database.select().from(biddingWantedItems).where(this.byName(accountId, name)).get();
        return row && WantedItemMapper.toAggregate(row);
    }

    async findAll(): Promise<WantedItem[]> {
        const rows = this.database.select().from(biddingWantedItems).all();
        return rows.map((row) => WantedItemMapper.toAggregate(row));
    }

    async save(wantedItem: WantedItem): Promise<void> {
        const { accountId, marketHashName, addedAt, ...changes } = WantedItemMapper.toRow(wantedItem, this.clock.now());
        this.database
            .insert(biddingWantedItems)
            .values({ accountId, marketHashName, addedAt, ...changes })
            .onConflictDoUpdate({
                target: [biddingWantedItems.accountId, biddingWantedItems.marketHashName],
                set: changes,
            })
            .run();
    }

    async removeByName(accountId: AccountId, name: MarketHashName): Promise<void> {
        this.database.delete(biddingWantedItems).where(this.byName(accountId, name)).run();
    }

    private byName(accountId: AccountId, name: MarketHashName) {
        return and(
            eq(biddingWantedItems.accountId, accountId.getValue()),
            eq(biddingWantedItems.marketHashName, name.getValue()),
        );
    }
}
