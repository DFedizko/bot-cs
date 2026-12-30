import { sql, type SQL } from "drizzle-orm";
import { check, index, integer, real, sqliteTable, text, type SQLiteColumn } from "drizzle-orm/sqlite-core";
import { DopplerPhase } from "@/contexts/shared-kernel/domain/doppler-phase";
import type { AppliedCharm, AppliedSticker } from "@/contexts/shared-kernel/domain/item-details";
import { TradeRecordOrigin } from "../../domain/trade-record/trade-record-origin";
import { TradeRecordStatus } from "../../domain/trade-record/trade-record-status";

const ORIGINS = Object.values(TradeRecordOrigin) as [TradeRecordOrigin, ...TradeRecordOrigin[]];
const STATUSES = Object.values(TradeRecordStatus) as [TradeRecordStatus, ...TradeRecordStatus[]];

const PHASES = Object.values(DopplerPhase) as [DopplerPhase, ...DopplerPhase[]];

const quoted = (value: string): SQL => sql.raw(`'${value}'`);
const oneOf = (column: SQLiteColumn, values: readonly string[]): SQL =>
    sql`${column} IN (${sql.join(values.map(quoted), sql`, `)})`;

export const tradeRecords = sqliteTable(
    "trade_records",
    {
        tradeRecordId: text("trade_record_id").primaryKey(),
        accountId: integer("account_id").notNull(),
        marketHashName: text("market_hash_name").notNull(),
        wearFloat: real("wear_float"),
        origin: text("origin", { enum: ORIGINS }).notNull(),
        status: text("status", { enum: STATUSES }).notNull(),
        purchaseId: integer("purchase_id").unique(),
        assetId: text("asset_id").unique(),
        depositId: integer("deposit_id").unique(),
        purchaseCents: integer("purchase_cents"),
        purchaseReferenceCents: integer("purchase_reference_cents"),
        purchaseAboveReferenceBps: integer("purchase_above_reference_bps"),
        listedCents: integer("listed_cents"),
        listedReferenceCents: integer("listed_reference_cents"),
        saleCents: integer("sale_cents"),
        saleReferenceCents: integer("sale_reference_cents"),
        creditedCents: integer("credited_cents"),
        boughtAt: integer("bought_at"),
        receivedAt: integer("received_at"),
        tradeLockEndsAt: integer("trade_lock_ends_at"),
        listedAt: integer("listed_at"),
        soldAt: integer("sold_at"),
        deliveredAt: integer("delivered_at"),
        reversalWindowEndsAt: integer("reversal_window_ends_at"),
        creditedAt: integer("credited_at"),
        profitCents: integer("profit_cents"),
        returnBps: integer("return_bps"),
        cycleTimeMs: integer("cycle_time_ms"),
        dailyReturnPpm: integer("daily_return_ppm"),
        notes: text("notes"),
        fadePercentage: real("fade_percentage"),
        bluePercentage: real("blue_percentage"),
        phase: text("phase", { enum: PHASES }),
        stickers: text("stickers", { mode: "json" }).$type<AppliedSticker[]>(),
        charms: text("charms", { mode: "json" }).$type<AppliedCharm[]>(),
        patternNumber: integer("pattern_number"),
        fullFloat: real("full_float"),
        paintIndex: integer("paint_index"),
        streamVersion: integer("stream_version").notNull(),
        updatedAt: integer("updated_at").notNull(),
    },
    (table) => [
        index("trade_records_account_status").on(table.accountId, table.status),
        index("trade_records_market_hash_name").on(table.marketHashName),
        index("trade_records_daily_return").on(table.dailyReturnPpm),
        index("trade_records_bought_at").on(table.boughtAt),
        index("trade_records_sold_at").on(table.soldAt),
        index("trade_records_return").on(table.returnBps),
        index("trade_records_above_reference").on(table.purchaseAboveReferenceBps),
        check("trade_records_origin", oneOf(table.origin, ORIGINS)),
        check("trade_records_status", oneOf(table.status, STATUSES)),
    ],
);
