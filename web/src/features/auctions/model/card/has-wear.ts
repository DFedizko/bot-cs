import { WEARS } from "@/shared/model/wear/wears";
import type { ItemDetails } from "../activity/item-details";

const WEAR_IN_NAME = new RegExp(`\\((?:${WEARS.join("|")})\\)`);

export const hasWear = (itemName: string | null, details: ItemDetails | null): boolean =>
    itemName === null ||
    WEAR_IN_NAME.test(itemName) ||
    (details?.wearName ?? null) !== null ||
    (details?.wearFloat ?? null) !== null;
