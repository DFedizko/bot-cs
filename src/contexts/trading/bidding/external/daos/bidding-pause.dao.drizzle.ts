import { eq } from "drizzle-orm";
import type { DrizzleDatabase } from "@/packages/external/database/drizzle-database";
import type { BiddingPauseDao } from "../../infrastructure/daos/bidding-pause.dao";
import type { BiddingPauseRow } from "../../infrastructure/daos/bidding-pause.row";
import { biddingPauses } from "../persistence/bidding-pauses.schema";

export class BiddingPauseDaoDrizzle implements BiddingPauseDao {
    constructor(private readonly database: DrizzleDatabase) {}

    async findAll(): Promise<BiddingPauseRow[]> {
        return this.database.select().from(biddingPauses).all();
    }

    async upsert(row: BiddingPauseRow): Promise<void> {
        const { pausedAt } = row;
        this.database
            .insert(biddingPauses)
            .values(row)
            .onConflictDoUpdate({ target: biddingPauses.accountId, set: { pausedAt } })
            .run();
    }

    async delete(accountId: number): Promise<void> {
        this.database.delete(biddingPauses).where(eq(biddingPauses.accountId, accountId)).run();
    }
}
