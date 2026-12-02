import z from "zod";
import type { AddWantedItemInput } from "../../infrastructure/controllers/add-wanted-item.http-controller";
import { accountIdField, itemNameField, maxForField } from "./wanted-item.fields";

export const addWantedItemSchema = z.object({
    accountId: accountIdField,
    name: itemNameField,
    maxFor: maxForField,
}) satisfies z.ZodType<AddWantedItemInput>;
