import z from "zod";
import { DEPOSIT_EXAMPLE } from "../../infrastructure/docs/deposit.example";

const PLAIN_DIGITS = /^\d+$/;
const ACCOUNT_ID_DESCRIPTION = "The CSGOEmpire user id of the account, in plain digits";
const DEPOSIT_ID_DESCRIPTION = "CSGOEmpire's id of the deposit (its trade id), in plain digits";
export const MAX_ITEMS_PER_DEPOSIT = 20;

const idInPath = (description: string, example: string) =>
    z
        .string()
        .regex(PLAIN_DIGITS)
        .meta({ description, examples: [example] })
        .transform(Number)
        .pipe(z.number().int().positive())
        .meta({ description });

export const accountIdField = idInPath(ACCOUNT_ID_DESCRIPTION, DEPOSIT_EXAMPLE.accountId);

export const depositIdField = idInPath(DEPOSIT_ID_DESCRIPTION, DEPOSIT_EXAMPLE.depositId);

export const coinValueField = z
    .number()
    .int()
    .positive()
    .meta({ description: "The price, in coin cents", examples: [DEPOSIT_EXAMPLE.coinValue] });

const depositItemField = z
    .object({
        itemId: z
            .number()
            .int()
            .positive()
            .meta({
                description: "The id of the inventory item, as the inventory route lists it",
                examples: [DEPOSIT_EXAMPLE.itemId],
            }),
        coinValue: coinValueField,
    })
    .meta({ examples: [{ itemId: DEPOSIT_EXAMPLE.itemId, coinValue: DEPOSIT_EXAMPLE.coinValue }] });

export const depositItemsField = z
    .array(depositItemField)
    .min(1)
    .max(MAX_ITEMS_PER_DEPOSIT)
    .meta({
        description: `The items to deposit with their prices, from 1 to ${MAX_ITEMS_PER_DEPOSIT}`,
        examples: [[{ itemId: DEPOSIT_EXAMPLE.itemId, coinValue: DEPOSIT_EXAMPLE.coinValue }]],
    });
