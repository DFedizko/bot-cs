import type { ReactNode } from "react";
import { AuctionsView } from "./view/auctions.view";
import { useAuctionsViewModel } from "./view-model/useAuctionsViewModel";

type AuctionsScreenProps = { accountId: string; renderTopbar: (summary: ReactNode) => ReactNode };

export function AuctionsScreen({ accountId, renderTopbar }: AuctionsScreenProps) {
    return <AuctionsView {...useAuctionsViewModel(accountId)} renderTopbar={renderTopbar} />;
}
