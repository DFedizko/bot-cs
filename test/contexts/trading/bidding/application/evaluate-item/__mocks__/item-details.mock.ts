import type { ItemDetails, SellerRecord } from "@/contexts/shared-kernel/events/item-details";

export const itemDetails: ItemDetails = {
    imageUrl: "https://community.akamai.steamstatic.com/economy/image/an-image",
    type: "Rifle",
    rarity: "Classified",
    wearName: "Field-Tested",
    wearFloat: 0.21,
    stickers: [
        {
            name: "A sticker",
            imageUrl: "https://community.akamai.steamstatic.com/economy/image/a-sticker",
            wear: null,
        },
    ],
    fadePercentage: null,
    bluePercentage: null,
};

export const sellerRecord: SellerRecord = { deliveryRate: 0.95, deliveryMinutes: 12 };
