import { and, asc, eq } from "drizzle-orm";
import type { DrizzleDatabase } from "@/packages/external/database/drizzle-database";
import type { PurchaseAttempt, PurchaseAttemptsDao } from "../../application/purchase-attempts.dao";
import { tradeRecordPurchaseAttempts as attempts } from "../persistence/trade-record-purchase-attempts.schema";

export class TradeRecordPurchaseAttemptsDaoDrizzle implements PurchaseAttemptsDao {
    constructor(private readonly database: DrizzleDatabase) {}

    async remember(attempt: PurchaseAttempt): Promise<void> {
        this.database.insert(attempts).values(attempt).onConflictDoNothing().run();
    }

    async findAll(accountId: number, depositId: number): Promise<PurchaseAttempt[]> {
        return this.database
            .select({
                accountId: attempts.accountId,
                depositId: attempts.depositId,
                kind: attempts.kind,
                valueCents: attempts.valueCents,
                attemptedAt: attempts.attemptedAt,
            })
            .from(attempts)
            .where(and(eq(attempts.accountId, accountId), eq(attempts.depositId, depositId)))
            .orderBy(asc(attempts.id))
            .all();
    }
}
