import z from "zod";
import { TradeRecordOrigin } from "../../domain/trade-record/trade-record-origin";
import { TradeRecordStatus } from "../../domain/trade-record/trade-record-status";
import { TRADE_RECORD_RETURNS, type TradeRecordReturn } from "../../application/trade-record-returns";
import { TradeRecordCurrency } from "../../application/list-trade-records/trade-record-currency";
import { TRADE_RECORD_EXAMPLE } from "../../infrastructure/docs/trade-record.example";

const PLAIN_DIGITS = /^\d+$/;
const LIST_SEPARATOR = ",";
const NOTES_MAX_LENGTH = 2_000;
const ID_DESCRIPTION = "The id of the trade record (a UUIDv7)";
const ACCOUNT_DESCRIPTION = "Only the trades of this CSGOEmpire account, by its user id in plain digits";
const STATUS_DESCRIPTION = "Only the trades in this status";
const ORIGIN_DESCRIPTION =
    "Only the trades of this origin: bot, manual (found in the CSGOEmpire history) or unknown (first seen when listed)";
const NAME_DESCRIPTION = "Only the trades of the item with this exact market name";
const SEARCH_DESCRIPTION = "Only the trades whose market name contains this text, case-insensitive";
const SEARCH_EXAMPLE = "redline";
const SHOW_IN_DESCRIPTION = `The currency to show every amount in, in its minor units (cents); leave it out for ${TradeRecordCurrency.COIN} cents`;
const SHOWN_DESCRIPTION =
    "The currency of every amount, in its minor units; only there when the request asks for a currency";
const INCLUDE_DESCRIPTION =
    "The returns to add to each record, comma separated: dailyReturn (dailyReturnPpm) and annualizedReturn (annualizedReturnPpm, compounded from the daily return)";

export const tradeRecordIdField = z.uuid().meta({ description: ID_DESCRIPTION, examples: [TRADE_RECORD_EXAMPLE.id] });

export const statusFilterField = z
    .enum(TradeRecordStatus)
    .meta({ description: STATUS_DESCRIPTION, examples: [TRADE_RECORD_EXAMPLE.status] })
    .optional()
    .meta({ description: STATUS_DESCRIPTION });

export const originFilterField = z
    .enum(TradeRecordOrigin)
    .meta({ description: ORIGIN_DESCRIPTION, examples: [TRADE_RECORD_EXAMPLE.origin] })
    .optional()
    .meta({ description: ORIGIN_DESCRIPTION });

export const accountFilterField = z
    .string()
    .regex(PLAIN_DIGITS)
    .meta({ description: ACCOUNT_DESCRIPTION, examples: [String(TRADE_RECORD_EXAMPLE.accountId)] })
    .transform(Number)
    .pipe(z.number().int().positive())
    .optional()
    .meta({ description: ACCOUNT_DESCRIPTION });

export const marketNameFilterField = z
    .string()
    .min(1)
    .meta({ description: NAME_DESCRIPTION, examples: [TRADE_RECORD_EXAMPLE.marketHashName] })
    .optional()
    .meta({ description: NAME_DESCRIPTION });

export const searchFilterField = z
    .string()
    .min(1)
    .meta({ description: SEARCH_DESCRIPTION, examples: [SEARCH_EXAMPLE] })
    .optional()
    .meta({ description: SEARCH_DESCRIPTION });

export const showInCurrencyField = z
    .enum(TradeRecordCurrency)
    .meta({ description: SHOW_IN_DESCRIPTION, examples: [TradeRecordCurrency.USD] })
    .optional()
    .meta({ description: SHOW_IN_DESCRIPTION });

export const shownCurrencyField = z
    .enum(TradeRecordCurrency)
    .optional()
    .meta({ description: SHOWN_DESCRIPTION, examples: [TradeRecordCurrency.USD] });

const RETURN_NAME = `(${TRADE_RECORD_RETURNS.join("|")})`;
const RETURN_NAMES = new RegExp(`^${RETURN_NAME}(${LIST_SEPARATOR}${RETURN_NAME})*$`);

export const includeReturnsField = z
    .string()
    .regex(RETURN_NAMES)
    .meta({ description: INCLUDE_DESCRIPTION, examples: [TRADE_RECORD_RETURNS.join(LIST_SEPARATOR)] })
    .transform((names) => names.split(LIST_SEPARATOR) as TradeRecordReturn[])
    .optional()
    .meta({ description: INCLUDE_DESCRIPTION });

export const purchaseCentsField = z
    .number()
    .int()
    .meta({ description: "What the item cost, in whole coin cents", examples: [TRADE_RECORD_EXAMPLE.purchaseCents] });

export const notesField = z
    .string()
    .max(NOTES_MAX_LENGTH)
    .meta({
        description: `Free notes about the trade, replacing the earlier ones (at most ${NOTES_MAX_LENGTH} characters)`,
        examples: [TRADE_RECORD_EXAMPLE.notes],
    });
