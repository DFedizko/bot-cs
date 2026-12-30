import { listActiveAuctions } from "../../model/live/list-active-auctions";
import { LastSeen } from "./last-seen";
import type { AuctionsViewModel } from "../../view-model/useAuctionsViewModel";

type ActivitySummaryProps = Pick<AuctionsViewModel, "status" | "auctions" | "clock"> & { isPaused: boolean };

export function ActivitySummary({ status, auctions, clock, isPaused }: ActivitySummaryProps) {
    if (status.kind === "connecting") return <p className="text-helper text-muted">Connecting</p>;
    if (status.kind === "returning") return <LastSeen since={status.since} clock={clock} />;
    if (status.kind === "lost") return <p className="text-helper text-warning">Not connected</p>;
    const active = listActiveAuctions(auctions);
    const leading = active.filter(({ skin }) => skin.highestBid?.by === "us").length;
    if (active.length === 0)
        return (
            <p className="text-helper text-muted">
                <span className="max-md:sr-only">{isPaused ? "Paused" : "Watching"}, </span>
                <b className="text-field-label text-ink">none active</b>
            </p>
        );
    return (
        <p className="text-helper whitespace-nowrap text-muted">
            {active.length} active
            <span className="max-md:sr-only">
                , <b className="text-field-label text-ink">leading {leading}</b>
            </span>
        </p>
    );
}
