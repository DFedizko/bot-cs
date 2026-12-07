import z from "zod";
import { paginatedSchema } from "@/packages/external/validation/paginated.schema";
import type { ListDepositsResponse } from "../../application/list-deposits/list-deposits.response";
import { DEPOSIT_ITEM_EXAMPLE, DEPOSITS_PAGE_EXAMPLE } from "../../infrastructure/docs/deposit.example";

const depositSchema = z
    .object({
        depositId: z
            .number()
            .int()
            .meta({ description: "CSGOEmpire's id of the deposit", examples: [DEPOSIT_ITEM_EXAMPLE.depositId] }),
        itemId: z
            .number()
            .int()
            .meta({ description: "The id of the deposited item", examples: [DEPOSIT_ITEM_EXAMPLE.itemId] }),
        marketHashName: z
            .string()
            .meta({ description: "The market name of the item", examples: [DEPOSIT_ITEM_EXAMPLE.marketHashName] }),
        coinValue: z
            .number()
            .int()
            .meta({ description: "The price, in coin cents", examples: [DEPOSIT_ITEM_EXAMPLE.coinValue] }),
        status: z
            .number()
            .int()
            .meta({
                description: "CSGOEmpire's trade status (3 means a buyer waits for the item)",
                examples: [DEPOSIT_ITEM_EXAMPLE.status],
            }),
        statusMessage: z
            .string()
            .nullable()
            .meta({
                description: "CSGOEmpire's name of the status, when it sends one",
                examples: [DEPOSIT_ITEM_EXAMPLE.statusMessage],
            }),
        deadline: z
            .string()
            .nullable()
            .meta({
                description: "When the item must be sent, once a buyer waits for it (ISO 8601)",
                examples: [DEPOSIT_ITEM_EXAMPLE.deadline],
            }),
    })
    .meta({ examples: [DEPOSIT_ITEM_EXAMPLE] });

export const listDepositsResponseSchema = paginatedSchema(
    depositSchema,
    DEPOSITS_PAGE_EXAMPLE,
) satisfies z.ZodType<ListDepositsResponse>;
