import { useParams } from "@tanstack/react-router";
import { AuctionsScreen } from "@/features/auctions";
import { AppTopbar, AppTopbarTitle } from "@/shared/ui/layouts/app-topbar";

const AUCTIONS_ROUTE = "/accounts/$accountId/auctions";

export function AuctionsPage() {
    const { accountId } = useParams({ from: AUCTIONS_ROUTE });
    return (
        <AuctionsScreen
            key={accountId}
            accountId={accountId}
            renderTopbar={(summary) => (
                <AppTopbar>
                    <AppTopbarTitle className="min-w-fit">Auctions</AppTopbarTitle>
                    {summary}
                </AppTopbar>
            )}
        />
    );
}
