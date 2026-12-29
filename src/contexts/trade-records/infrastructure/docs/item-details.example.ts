import type { AppliedCharm, AppliedSticker, ItemDetails } from "@/contexts/shared-kernel/domain/item-details";

export const PERCENTAGE_EXAMPLE = 97.5;

export const STICKER_EXAMPLE = {
    name: "Sticker | Crown (Foil)",
    slot: 2,
    stickerId: 4001,
    wear: null,
    offsetX: 0.25,
    offsetY: -0.5,
} satisfies AppliedSticker;

export const CHARM_EXAMPLE = { name: "Charm | Lil' Ava", slot: 0, charmId: 12 } satisfies AppliedCharm;

export const ITEM_DETAILS_EXAMPLE = {
    fadePercentage: null,
    bluePercentage: null,
    phase: null,
    stickers: [STICKER_EXAMPLE],
    charms: [CHARM_EXAMPLE],
} satisfies ItemDetails;
