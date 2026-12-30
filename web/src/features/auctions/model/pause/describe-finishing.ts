const NONE_LEFT = "No auction is left to finish.";

export function describeFinishing(count: number): string {
    if (count === 0) return NONE_LEFT;
    return count === 1 ? "1 auction is still being finished." : `${count} auctions are still being finished.`;
}
