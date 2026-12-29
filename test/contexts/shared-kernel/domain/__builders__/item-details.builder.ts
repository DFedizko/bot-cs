import { DopplerPhase } from "@/contexts/shared-kernel/domain/doppler-phase";
import type { AppliedCharm, AppliedSticker, ItemDetails } from "@/contexts/shared-kernel/domain/item-details";

export const itemDetails = (overrides: Partial<ItemDetails> = {}): ItemDetails => ({
    fadePercentage: null,
    bluePercentage: null,
    stickers: null,
    charms: null,
    phase: null,
    ...overrides,
});

export const appliedSticker = (overrides: Partial<AppliedSticker> = {}): AppliedSticker => ({
    name: "Sticker | Crown (Foil)",
    slot: 0,
    stickerId: 4001,
    wear: null,
    offsetX: null,
    offsetY: null,
    ...overrides,
});

export const appliedCharm = (overrides: Partial<AppliedCharm> = {}): AppliedCharm => ({
    name: "Charm | Lil' Ava",
    slot: 0,
    charmId: 12,
    ...overrides,
});

export const fullItemDetails = (overrides: Partial<ItemDetails> = {}): ItemDetails => ({
    fadePercentage: 97.5,
    bluePercentage: 62.4,
    stickers: [appliedSticker(), appliedSticker({ slot: 2, offsetX: 0.25, offsetY: -0.5 })],
    charms: [appliedCharm()],
    phase: DopplerPhase.PHASE_2,
    ...overrides,
});
