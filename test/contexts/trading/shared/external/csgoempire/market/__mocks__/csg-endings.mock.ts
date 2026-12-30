// Texts: production, 9 days of purchases and listings.
export const PURCHASE_ENDINGS = {
    sellerFailed: "The sender failed the trade and was penalized.",
    neverSent: "[Trading Automation] Trade is disputed and no trade offer was sent by seller to buyer",
    byAutomation: "Completed by trading automation",
} as const;

export const CANCELED_BY_SELLER = "Trade canceled by depositor";
