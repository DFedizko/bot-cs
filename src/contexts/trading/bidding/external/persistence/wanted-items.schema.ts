import { sql, type SQL } from "drizzle-orm";
import { check, integer, primaryKey, sqliteTable, text, type SQLiteColumn } from "drizzle-orm/sqlite-core";
import { MaxForType } from "../../domain/wanted-item/max-for/max-for";

const MAX_FOR_TYPES = [MaxForType.PERCENTAGE, MaxForType.VALUE] as const;
const ENABLED_BY_DEFAULT = true;

const quoted = (value: string): SQL => sql.raw(`'${value}'`);

const holdsOnly = (type: MaxForType, kept: SQLiteColumn, cleared: SQLiteColumn, typeColumn: SQLiteColumn): SQL =>
    sql`(${typeColumn} = ${quoted(type)} AND ${kept} IS NOT NULL AND ${cleared} IS NULL)`;

export const biddingWantedItems = sqliteTable(
    "bidding_wanted_items",
    {
        accountId: integer("account_id").notNull(),
        marketHashName: text("market_hash_name").notNull(),
        maxForType: text("max_for_type", { enum: MAX_FOR_TYPES }).notNull(),
        maxForPercentage: text("max_for_percentage"),
        maxForValueCents: integer("max_for_value_cents"),
        enabled: integer("enabled", { mode: "boolean" }).notNull().default(ENABLED_BY_DEFAULT),
        addedAt: integer("added_at").notNull(),
        updatedAt: integer("updated_at").notNull(),
    },
    (table) => [
        primaryKey({ columns: [table.accountId, table.marketHashName] }),
        check(
            "bidding_wanted_items_max_for_type",
            sql`${table.maxForType} IN (${sql.join(MAX_FOR_TYPES.map(quoted), sql`, `)})`,
        ),
        check(
            "bidding_wanted_items_one_max_for",
            sql`${holdsOnly(MaxForType.PERCENTAGE, table.maxForPercentage, table.maxForValueCents, table.maxForType)} OR ${holdsOnly(MaxForType.VALUE, table.maxForValueCents, table.maxForPercentage, table.maxForType)}`,
        ),
    ],
);
