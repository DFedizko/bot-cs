import { eq } from "drizzle-orm";
import type { DrizzleDatabase } from "@/packages/external/database/drizzle-database";
import type { AuctionParticipationDao } from "../../infrastructure/daos/auction-participation.dao";
import type { AuctionParticipationRow } from "../../infrastructure/daos/auction-participation.row";
import { auctionParticipations as participations } from "../persistence/auction-participations.schema";

export class AuctionParticipationDaoDrizzle implements AuctionParticipationDao {
    constructor(private readonly database: DrizzleDatabase) {}

    async findByAuctionId(auctionId: number): Promise<AuctionParticipationRow | undefined> {
        return this.database.select().from(participations).where(eq(participations.auctionId, auctionId)).get();
    }

    async findByAccountId(accountId: number): Promise<AuctionParticipationRow[]> {
        return this.database.select().from(participations).where(eq(participations.accountId, accountId)).all();
    }

    async findAll(): Promise<AuctionParticipationRow[]> {
        return this.database.select().from(participations).all();
    }

    async upsert(row: AuctionParticipationRow): Promise<void> {
        const { accountId, maxBidCents, endsAt, updatedAt } = row;
        this.database
            .insert(participations)
            .values(row)
            .onConflictDoUpdate({
                target: participations.auctionId,
                set: { accountId, maxBidCents, endsAt, updatedAt },
            })
            .run();
    }

    async delete(auctionId: number): Promise<void> {
        this.database.delete(participations).where(eq(participations.auctionId, auctionId)).run();
    }
}
