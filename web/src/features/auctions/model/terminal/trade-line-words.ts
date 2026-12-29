import type { TradeStepName } from "../activity/skin-step";
import type { LineTone } from "./terminal-line";

type TradeWords = { tag: string; tone: LineTone; value: string };

export const TRADE_LINE_WORDS: Readonly<Record<TradeStepName, TradeWords>> = {
    bought: { tag: "bought", tone: "win", value: "" },
    awaiting_offer: { tag: "offer", tone: "plain", value: "waiting" },
    offer_accepted: { tag: "offer", tone: "plain", value: "accepted" },
    received: { tag: "offer", tone: "plain", value: "received" },
    delivery_failed: { tag: "failed", tone: "bad", value: "not delivered" },
    purchase_disputed: { tag: "failed", tone: "bad", value: "disputed" },
    purchase_cancelled: { tag: "failed", tone: "bad", value: "cancelled" },
    listed: { tag: "listed", tone: "plain", value: "" },
    buyer_found: { tag: "buyer", tone: "us", value: "" },
    sale_offer_sent: { tag: "sale", tone: "plain", value: "offer sent" },
    sale_offer_cancelled: { tag: "sale", tone: "against", value: "cancelled" },
    sale_accepted: { tag: "sale", tone: "plain", value: "accepted" },
    held: { tag: "held", tone: "plain", value: "" },
    listing_cancelled: { tag: "sale", tone: "against", value: "unlisted" },
    sale_disputed: { tag: "sale", tone: "bad", value: "disputed" },
    sale_reversed: { tag: "sale", tone: "bad", value: "reversed" },
    credited: { tag: "sold", tone: "good", value: "" },
};
