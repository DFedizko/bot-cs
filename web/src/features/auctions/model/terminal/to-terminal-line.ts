import type { ActivityEntry, DecidedEntry, SeenEntry, TradeEntry } from "../activity/activity-entry";
import { formatCoins } from "../card/format-coins";
import { formatDifference } from "../card/format-difference";
import { formatProfit } from "../card/format-profit";
import { REFUSAL_WORDS } from "../card/refusal-words";
import { toSkinName } from "../card/to-skin-name";
import type { TerminalLine } from "./terminal-line";
import { TRADE_LINE_WORDS } from "./trade-line-words";

const NO_VALUE = "";
const NO_PRICE = "no price";

const nameOf = ({ itemName }: { itemName: string | null }) => toSkinName(itemName).fullName;

const coins = (cents: number | null) => (cents === null ? NO_PRICE : formatCoins(cents));

const toSeenLine = ({ count, latestName }: SeenEntry): TerminalLine => ({
    tag: "seen",
    tone: "quiet",
    text: toSkinName(latestName).fullName,
    value: count > 1 ? `+${count - 1} more` : NO_VALUE,
});

const toSkipLine = (entry: DecidedEntry): TerminalLine => ({
    tag: "skip",
    tone: "quiet",
    text: nameOf(entry),
    value: entry.overMaxCents > 0 && entry.maxCents > 0 ? formatDifference(entry.priceCents, entry.maxCents) : NO_VALUE,
});

const toTradeLine = (entry: TradeEntry): TerminalLine => {
    const { tag, tone, value } = TRADE_LINE_WORDS[entry.kind];
    const price = entry.priceCents === null ? NO_VALUE : formatCoins(entry.priceCents);
    const figure = entry.kind === "credited" && entry.profitCents !== null ? formatProfit(entry.profitCents) : price;
    return { tag, tone, text: nameOf(entry), value: value || figure };
};

export function toTerminalLine(entry: ActivityEntry): TerminalLine {
    switch (entry.kind) {
        case "seen":
            return toSeenLine(entry);
        case "online":
            return { tag: "online", tone: "good", text: "Marketplace connected", value: NO_VALUE };
        case "offline":
            return {
                tag: "lost",
                tone: "bad",
                text: "Marketplace not answering",
                value: entry.attempt ? `try ${entry.attempt}` : NO_VALUE,
            };
        case "bidding_paused":
            return { tag: "pause", tone: "against", text: "Bidding paused", value: NO_VALUE };
        case "bidding_resumed":
            return { tag: "resume", tone: "good", text: "Bidding resumed", value: NO_VALUE };
        case "approved":
            return { tag: "match", tone: "plain", text: nameOf(entry), value: formatCoins(entry.priceCents) };
        case "rejected":
        case "skipped":
            return toSkipLine(entry);
        case "bid_placed":
            return { tag: "bid", tone: "us", text: nameOf(entry), value: formatCoins(entry.priceCents) };
        case "bid_refused":
            return { tag: "refuse", tone: "bad", text: nameOf(entry), value: REFUSAL_WORDS[entry.reason] };
        case "leading":
            return { tag: "lead", tone: "plain", text: nameOf(entry), value: formatCoins(entry.highestBidCents) };
        case "outbid":
            return { tag: "outbid", tone: "against", text: nameOf(entry), value: formatCoins(entry.highestBidCents) };
        case "won":
            return { tag: "won", tone: "win", text: nameOf(entry), value: coins(entry.priceCents) };
        case "lost":
            return { tag: "missed", tone: "plain", text: nameOf(entry), value: coins(entry.priceCents) };
        case "left":
            return { tag: "left", tone: "plain", text: nameOf(entry), value: coins(entry.priceCents) };
        case "not_joined":
            return { tag: "pass", tone: "plain", text: nameOf(entry), value: "not joined" };
        default:
            return toTradeLine(entry);
    }
}
