import type { StickerDetails } from "../activity/item-details";

const PERCENT = 100;
const CLEAN = "Clean";
const NOT_GIVEN = "Wear not given";

export function describeSticker({ wear }: Pick<StickerDetails, "wear">): string {
    if (wear === null) return NOT_GIVEN;
    return wear === 0 ? CLEAN : `${Math.max(1, Math.round(wear * PERCENT))}% scratched`;
}
