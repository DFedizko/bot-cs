import z from "zod";
import { queryOptionsSchema } from "@/packages/external/validation/query-options.schema";
import type { ListInventoryInput } from "../../infrastructure/controllers/list-inventory.http-controller";
import type { ListDepositsInput } from "../../infrastructure/controllers/list-deposits.http-controller";
import type { DepositItemsInput } from "../../infrastructure/controllers/deposit-items.http-controller";
import type { UpdateDepositPriceInput } from "../../infrastructure/controllers/update-deposit-price.http-controller";
import type { CancelDepositInput } from "../../infrastructure/controllers/cancel-deposit.http-controller";
import type { SellDepositNowInput } from "../../infrastructure/controllers/sell-deposit-now.http-controller";
import { accountIdField, coinValueField, depositIdField, depositItemsField } from "./deposit.fields";

export const listInventorySchema = queryOptionsSchema({
    accountId: accountIdField,
}) satisfies z.ZodType<ListInventoryInput>;

export const listDepositsSchema = queryOptionsSchema({
    accountId: accountIdField,
}) satisfies z.ZodType<ListDepositsInput>;

export const depositItemsSchema = z.object({
    accountId: accountIdField,
    items: depositItemsField,
}) satisfies z.ZodType<DepositItemsInput>;

export const updateDepositPriceSchema = z.object({
    accountId: accountIdField,
    depositId: depositIdField,
    coinValue: coinValueField,
}) satisfies z.ZodType<UpdateDepositPriceInput>;

export const depositActionSchema = z.object({
    accountId: accountIdField,
    depositId: depositIdField,
}) satisfies z.ZodType<CancelDepositInput & SellDepositNowInput>;
