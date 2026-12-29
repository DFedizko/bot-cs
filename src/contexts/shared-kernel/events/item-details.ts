export type StickerDetails = { name: string; imageUrl: string; wear: number | null };

export type ItemDetails = {
    imageUrl: string;
    type: string;
    rarity: string;
    wearName: string | null;
    wearFloat: number | null;
    stickers: StickerDetails[] | null;
    fadePercentage: number | null;
    bluePercentage: number | null;
};

export type SellerRecord = { deliveryRate: number | null; deliveryMinutes: number | null };
