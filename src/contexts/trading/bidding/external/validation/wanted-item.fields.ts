import z from "zod";
import { MAX_PAGE_SIZE } from "@/packages/building-blocks/pagination";
import { MaxForType } from "../../domain/wanted-item/max-for/max-for";
import { WANTED_ITEM_EXAMPLE } from "../../infrastructure/docs/wanted-item.example";
import type { MaxForInCurrency } from "../../application/max-for-in-currency";
import { DEFAULT_USER_CURRENCY } from "@/contexts/shared-kernel/domain/user-currency";
import { userCurrencyField } from "./user-currency.field";

const PLAIN_DIGITS = /^\d+$/;
const ACCOUNT_ID_DESCRIPTION = "The CSGOEmpire user id of the account, in plain digits";

export const accountIdField = z
    .string()
    .regex(PLAIN_DIGITS)
    .meta({
        description: ACCOUNT_ID_DESCRIPTION,
        examples: [WANTED_ITEM_EXAMPLE.accountId],
    })
    .transform(Number)
    .pipe(z.number().int().positive())
    .meta({ description: ACCOUNT_ID_DESCRIPTION });

export const itemNameField = z.string().meta({
    description: "The market name of the item, as CSGOEmpire lists it (2 to 100 characters)",
    examples: [WANTED_ITEM_EXAMPLE.name],
});

const MAX_PERCENTAGE_EXAMPLE = { type: MaxForType.PERCENTAGE, value: WANTED_ITEM_EXAMPLE.maxPercentage };
const MAX_VALUE_EXAMPLE = { type: MaxForType.VALUE, value: WANTED_ITEM_EXAMPLE.maxValue };

const maxPercentageField = z
    .object({
        type: z.literal(MaxForType.PERCENTAGE).meta({ description: "The max for is a percentage" }),
        value: z.union([z.string(), z.number()]).meta({
            description: "The percentage over the item's recommended price (-3 pays at most 3% below it)",
            examples: [WANTED_ITEM_EXAMPLE.maxPercentage],
        }),
    })
    .meta({
        description: "The highest price to pay, as a percentage over the item's recommended price",
        examples: [MAX_PERCENTAGE_EXAMPLE],
    });

const maxValueField = z
    .object({
        type: z.literal(MaxForType.VALUE).meta({ description: "The max for is a fixed value" }),
        value: z
            .number()
            .int()
            .meta({
                description:
                    "The highest price to pay, above zero, in the minor units of its currency (19400 coin cents pays at most 194.00 coins)",
                examples: [WANTED_ITEM_EXAMPLE.maxValue],
            }),
        currency: userCurrencyField.optional().meta({
            description: `The currency of the value; the bot stores it in coin cents. Leave it out for ${DEFAULT_USER_CURRENCY} cents`,
        }),
    })
    .meta({
        description: "The highest price to pay, as a fixed value whatever the recommended price",
        examples: [MAX_VALUE_EXAMPLE],
    });

type RawMaxFor = z.infer<typeof maxPercentageField> | z.infer<typeof maxValueField>;

const toMaxForInCurrency = (maxFor: RawMaxFor): MaxForInCurrency =>
    maxFor.type === MaxForType.PERCENTAGE ? { ...maxFor, value: String(maxFor.value) } : maxFor;

export const maxForField = z
    .discriminatedUnion("type", [maxPercentageField, maxValueField])
    .meta({
        description: "The highest price to pay: either a percentage over the recommended price or a fixed value",
        examples: [MAX_PERCENTAGE_EXAMPLE, MAX_VALUE_EXAMPLE],
    })
    .transform(toMaxForInCurrency);

export const enabledField = z.boolean().meta({
    description: "true to bid on the item again, false to pause it",
    examples: [WANTED_ITEM_EXAMPLE.enabled],
});

const TRUE = "true";
const FALSE = "false";
const ENABLED_FILTER_DESCRIPTION =
    "true lists only the enabled items, false only the disabled ones; leave it out to list both";

export const enabledFilterField = z
    .enum([TRUE, FALSE])
    .meta({ description: ENABLED_FILTER_DESCRIPTION, examples: [TRUE] })
    .transform((enabled) => enabled === TRUE)
    .optional()
    .meta({ description: ENABLED_FILTER_DESCRIPTION });

const TEXT_FILTER_DESCRIPTION =
    "Lists only the items whose name holds every word of this text, in any order, ignoring case and the symbols |, ( and )";

export const textFilterField = z
    .string()
    .meta({ description: TEXT_FILTER_DESCRIPTION, examples: [WANTED_ITEM_EXAMPLE.searchText] })
    .trim()
    .min(1)
    .optional()
    .meta({ description: TEXT_FILTER_DESCRIPTION });

const NAMES_FILTER_DESCRIPTION = `Lists only the items with exactly one of these market names, up to ${MAX_PAGE_SIZE}. Repeat the parameter for each name; ask for a page size that holds them all to get them in one page`;

const BLANK_NAME_MESSAGE = "Expected no blank name";

const toList = (value: unknown): unknown => (typeof value === "string" ? [value] : value);

const holdsNoBlank = (names: string[]): boolean => names.every((name) => name.trim().length > 0);

export const namesFilterField = z
    .preprocess(
        toList,
        z
            .array(z.string())
            .max(MAX_PAGE_SIZE)
            .refine(holdsNoBlank, BLANK_NAME_MESSAGE)
            .meta({ description: NAMES_FILTER_DESCRIPTION, examples: [[WANTED_ITEM_EXAMPLE.name]] }),
    )
    .optional()
    .meta({ description: NAMES_FILTER_DESCRIPTION });
