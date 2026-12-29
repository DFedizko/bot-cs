import type { AppliedCharm, AppliedSticker, ItemDetails } from "./item-details";
import { PhasedItemName } from "./phased-item-name";

type Reported<T> = { [Field in keyof T]?: unknown };

export type ReportedSticker = Reported<AppliedSticker>;
export type ReportedCharm = Reported<AppliedCharm>;

export type ReportedItem = {
    marketHashName: string;
    fadePercentage?: unknown;
    bluePercentage?: unknown;
    stickers: ReportedSticker[] | null;
    charms: ReportedCharm[] | null;
};

export class KnownItemDetails {
    private static readonly DECIMAL_TEXT = /^\d+(\.\d+)?$/;

    static from({ marketHashName, ...item }: ReportedItem): ItemDetails {
        return {
            fadePercentage: KnownItemDetails.percentageOrNull(item.fadePercentage),
            bluePercentage: KnownItemDetails.percentageOrNull(item.bluePercentage),
            stickers: item.stickers?.flatMap((sticker) => KnownItemDetails.stickerOf(sticker)) ?? null,
            charms: item.charms?.flatMap((charm) => KnownItemDetails.charmOf(charm)) ?? null,
            phase: PhasedItemName.read(marketHashName).getPhase(),
        };
    }

    private static percentageOrNull(value: unknown): number | null {
        const isDecimalText = typeof value === "string" && KnownItemDetails.DECIMAL_TEXT.test(value);
        return KnownItemDetails.numberOrNull(isDecimalText ? Number(value) : value);
    }

    private static numberOrNull(value: unknown): number | null {
        return typeof value === "number" && Number.isFinite(value) ? value : null;
    }

    private static stickerOf({ name, slot, stickerId, wear, offsetX, offsetY }: ReportedSticker): AppliedSticker[] {
        if (!KnownItemDetails.isName(name)) return [];
        return [
            {
                name,
                slot: KnownItemDetails.numberOrNull(slot),
                stickerId: KnownItemDetails.numberOrNull(stickerId),
                wear: KnownItemDetails.numberOrNull(wear),
                offsetX: KnownItemDetails.numberOrNull(offsetX),
                offsetY: KnownItemDetails.numberOrNull(offsetY),
            },
        ];
    }

    private static isName(name: unknown): name is string {
        return typeof name === "string" && name.trim().length > 0;
    }

    private static charmOf({ name, slot, charmId }: ReportedCharm): AppliedCharm[] {
        if (!KnownItemDetails.isName(name)) return [];
        return [
            {
                name,
                slot: KnownItemDetails.numberOrNull(slot),
                charmId: KnownItemDetails.numberOrNull(charmId),
            },
        ];
    }
}
