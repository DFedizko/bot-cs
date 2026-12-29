export type StickerDetails = { name: string; imageUrl: string | null; wear: number | null };

export type ItemDetails = {
    imageUrl: string | null;
    type: string | null;
    rarity: string | null;
    wearName: string | null;
    wearFloat: number | null;
    stickers: ReadonlyArray<StickerDetails> | null;
    fadePercentage: number | null;
    bluePercentage: number | null;
};

export type SellerRecord = { deliveryRate: number | null; deliveryMinutes: number | null };
