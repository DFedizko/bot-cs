import { integer, sqliteTable } from "drizzle-orm/sqlite-core";

export const auctionParticipations = sqliteTable("bidding_auction_participations", {
    auctionId: integer("auction_id").primaryKey(),
    accountId: integer("account_id").notNull(),
    maxBidCents: integer("max_bid_cents").notNull(),
    endsAt: integer("ends_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
});
