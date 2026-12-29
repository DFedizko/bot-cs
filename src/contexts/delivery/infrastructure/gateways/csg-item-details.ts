import type { ItemDetails } from "@/contexts/shared-kernel/domain/item-details";
import {
    KnownItemDetails,
    type ReportedCharm,
    type ReportedSticker,
} from "@/contexts/shared-kernel/domain/known-item-details";
import type {
    TradeWithdrawalItem,
    TradeWithdrawalKeychain,
    TradeWithdrawalSticker,
} from "../http/csgoempire/types/trade-withdrawal";

export class CsgItemDetails {
    static of({
        market_name,
        fade_percentage,
        blue_percentage,
        stickers,
        keychains,
    }: TradeWithdrawalItem): ItemDetails {
        return KnownItemDetails.from({
            marketHashName: market_name,
            fadePercentage: fade_percentage,
            bluePercentage: blue_percentage,
            stickers: Array.isArray(stickers) ? stickers.map((sticker) => CsgItemDetails.stickerOf(sticker)) : null,
            charms: Array.isArray(keychains) ? keychains.map((keychain) => CsgItemDetails.charmOf(keychain)) : null,
        });
    }

    private static stickerOf(sticker: TradeWithdrawalSticker | null): ReportedSticker {
        return {
            name: sticker?.name,
            slot: sticker?.slot,
            stickerId: sticker?.stickerId ?? sticker?.sticker_id,
            wear: sticker?.wear,
            offsetX: sticker?.offsetX,
            offsetY: sticker?.offsetY,
        };
    }

    private static charmOf(keychain: TradeWithdrawalKeychain | null): ReportedCharm {
        return { name: keychain?.name, slot: keychain?.slot, charmId: keychain?.keychainId };
    }
}
