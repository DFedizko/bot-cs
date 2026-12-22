import type z from "zod";
import { queryOptionsSchema } from "@/packages/external/validation/query-options.schema";
import {
    DEFAULT_WANTED_ITEMS_SORT,
    WANTED_ITEMS_SORT_FIELDS,
} from "../../application/list-wanted-items/list-wanted-items.query";
import type { ListWantedItemsInput } from "../../infrastructure/controllers/list-wanted-items.http-controller";
import { accountIdField, enabledFilterField, namesFilterField, textFilterField } from "./wanted-item.fields";
import { showInCurrencyField } from "./user-currency.field";

export const listWantedItemsSchema = queryOptionsSchema(
    { accountId: accountIdField, currency: showInCurrencyField },
    {
        sort: { fields: WANTED_ITEMS_SORT_FIELDS, default: DEFAULT_WANTED_ITEMS_SORT },
        filters: { enabled: enabledFilterField, q: textFilterField, names: namesFilterField },
    },
) satisfies z.ZodType<ListWantedItemsInput>;
