import type { ItemInspection } from "@/contexts/shared-kernel/domain/item-inspection";

export const ITEM_INSPECTION_EXAMPLE = {
    patternNumber: 412,
    paintIndex: 419,
} satisfies Partial<ItemInspection>;

export const RARE_PATTERNS_EXAMPLE: string[] = ["Fire & Ice 2nd Max"];
