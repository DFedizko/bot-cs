import { LastSeen } from "./last-seen";
import type { AuctionsViewModel } from "../../view-model/useAuctionsViewModel";

type ActivitySummaryProps = Pick<AuctionsViewModel, "status" | "auctions" | "clock">;

const CLOSED = ["won", "lost", "left", "not_joined"];

export function ActivitySummary({ status, auctions, clock }: ActivitySummaryProps) {
    if (status.kind === "connecting") return <p className="text-helper text-muted">Connecting</p>;
    if (status.kind === "returning") return <LastSeen since={status.since} clock={clock} />;
    if (status.kind === "lost") return <p className="text-helper text-warning">Not connected</p>;
    const active = auctions.filter(({ skin }) => !CLOSED.includes(skin.step));
    const leading = active.filter(({ skin }) => skin.highestBid?.by === "us").length;
    if (active.length === 0)
        return (
            <p className="text-helper text-muted">
                Watching, <b className="text-field-label text-ink">none active</b>
            </p>
        );
    return (
        <p className="text-helper whitespace-nowrap text-muted">
            {active.length} active, <b className="text-field-label text-ink">leading {leading}</b>
        </p>
    );
}
