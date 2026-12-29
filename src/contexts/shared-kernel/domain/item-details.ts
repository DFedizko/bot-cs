import type { DopplerPhase } from "./doppler-phase";

export type AppliedSticker = {
    name: string;
    slot: number | null;
    stickerId: number | null;
    wear: number | null;
    offsetX: number | null;
    offsetY: number | null;
};

export type AppliedCharm = { name: string; slot: number | null; charmId: number | null };

export type ItemDetails = {
    fadePercentage: number | null;
    bluePercentage: number | null;
    stickers: AppliedSticker[] | null;
    charms: AppliedCharm[] | null;
    phase: DopplerPhase | null;
};
