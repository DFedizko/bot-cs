import { useTicking } from "@/shared/hooks/useTicking";
import type { Ticker } from "@/shared/lib/time/ticker";
import { formatAgo } from "../../model/card/format-ago";

type LastSeenProps = { since: number; clock: Ticker };

const NOW = "now";

export function LastSeen({ since, clock }: LastSeenProps) {
    const age = useTicking(clock, (now) => formatAgo(now - since));
    return (
        <p className="text-helper text-muted">{age === NOW ? "Reconnecting" : `Reconnecting, last seen ${age} ago`}</p>
    );
}
