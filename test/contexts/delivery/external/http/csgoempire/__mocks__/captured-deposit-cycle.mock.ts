import type { GetActiveTradesDeposit } from "@/contexts/delivery/infrastructure/http/csgoempire/get-active-trades";
import { tradeDeposit } from "./trade-deposit.mock";

type CapturedDeposit = Partial<GetActiveTradesDeposit> & Pick<GetActiveTradesDeposit, "id" | "metadata">;

export const CAPTURED_DEPOSIT_ID = 370209840;
export const CAPTURED_ASSET_ID = "43610773102";
export const CAPTURED_BUYER_STEAM_ID = "76561199863798041";
export const CAPTURED_TRADE_URL = "https://steamcommunity.com/tradeoffer/new/?partner=1903532313&token=REDACTED";
export const CAPTURED_EXPIRES_AT = 1796265659;
const CAPTURED_TRADE_OFFER_ID = 31315184;

const capturedItem = () => ({
    ...tradeDeposit().item,
    market_name: "StatTrak™ MP7 | Armor Core (Field-Tested)",
    market_value: 3.26,
    asset_id: Number(CAPTURED_ASSET_ID),
});

const fromCapture = (captured: CapturedDeposit): GetActiveTradesDeposit => ({
    ...tradeDeposit(),
    status: undefined,
    status_message: undefined,
    tradeoffer_id: undefined,
    total_value: 326,
    item_id: 4373098250,
    item: capturedItem(),
    ...captured,
});

export const capturedListedDeposit = () =>
    fromCapture({
        id: CAPTURED_DEPOSIT_ID,
        status: 2,
        metadata: { auction_number_of_bids: 0, item_inspected: true },
    });

export const capturedConfirmingDeposit = () =>
    fromCapture({
        id: CAPTURED_DEPOSIT_ID,
        status: 4,
        status_message: "Confirming",
        tradeoffer_id: CAPTURED_TRADE_OFFER_ID,
        metadata: {},
    });

export const capturedSendingDeposit = () =>
    fromCapture({
        id: CAPTURED_DEPOSIT_ID,
        status: 3,
        status_message: "Sending",
        tradeoffer_id: CAPTURED_TRADE_OFFER_ID,
        metadata: {
            item_validation: { numWrongItemDetections: 0, validItemDetected: false },
            expires_at: CAPTURED_EXPIRES_AT,
            trade_url: CAPTURED_TRADE_URL,
            partner: {
                steam_id: CAPTURED_BUYER_STEAM_ID,
                steam_name: "3",
                avatar: "https://avatars.steamstatic.com/fd928a00cf1ded6487bc1b3b8e28f3fe62186e63.jpg",
                avatar_full: "https://avatars.steamstatic.com/fd928a00cf1ded6487bc1b3b8e28f3fe62186e63_full.jpg",
                profile_url: `https://steamcommunity.com/profiles/${CAPTURED_BUYER_STEAM_ID}/`,
                timecreated: 1749137757,
                steam_level: 6,
            },
        },
    });

export const capturedSellerClickedSendDeposit = () =>
    fromCapture({
        id: CAPTURED_DEPOSIT_ID,
        tradeoffer_id: CAPTURED_TRADE_OFFER_ID,
        metadata: { seller_clicked_send_at: 1796222624 },
    });

export const capturedSentDeposit = () =>
    fromCapture({
        id: CAPTURED_DEPOSIT_ID,
        status: 5,
        status_message: "Sent",
        tradeoffer_id: CAPTURED_TRADE_OFFER_ID,
        metadata: { item_validation: { validItemDetected: true, validatedAt: 1796222675 }, expires_at: 1796265875 },
    });

export const capturedCompletedDeposit = () =>
    fromCapture({
        id: CAPTURED_DEPOSIT_ID,
        status: 13,
        status_message: "Completed But Reversible",
        tradeoffer_id: CAPTURED_TRADE_OFFER_ID,
        metadata: {
            verified_as_accepted_by_automation: true,
            completed_but_reversible_at: 1796222784,
            trade_protection_end_at: 1796829000,
        },
    });
