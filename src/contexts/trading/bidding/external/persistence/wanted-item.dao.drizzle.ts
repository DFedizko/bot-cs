import { and, eq, type SQL } from "drizzle-orm";
import type { DrizzleDatabase } from "@/packages/external/database/drizzle-database";
import type { WantedItemDao } from "../../infrastructure/persistence/wanted-item.dao";
import type { WantedItemRow } from "../../infrastructure/persistence/wanted-item.row";
import { biddingWantedItems as items } from "./wanted-items.schema";

export class WantedItemDaoDrizzle
    implements WantedItemDao.FindByName, WantedItemDao.FindAll, WantedItemDao.Upsert, WantedItemDao.Delete
{
    constructor(private readonly database: DrizzleDatabase) {}

    async findByName(accountId: number, name: string): Promise<WantedItemRow | undefined> {
        return this.database.select().from(items).where(this.byName(accountId, name)).get();
    }

    async findAll(): Promise<WantedItemRow[]> {
        return this.database.select().from(items).all();
    }

    async upsert(row: WantedItemRow): Promise<void> {
        const { maxForType, maxForPercentage, maxForValueCents, enabled, updatedAt } = row;
        this.database
            .insert(items)
            .values(row)
            .onConflictDoUpdate({
                target: [items.accountId, items.marketHashName],
                set: { maxForType, maxForPercentage, maxForValueCents, enabled, updatedAt },
            })
            .run();
    }

    async delete(accountId: number, name: string): Promise<void> {
        this.database.delete(items).where(this.byName(accountId, name)).run();
    }

    private byName(accountId: number, name: string): SQL | undefined {
        return and(eq(items.accountId, accountId), eq(items.marketHashName, name));
    }
}
