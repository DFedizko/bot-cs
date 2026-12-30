import { Skeleton } from "@/shared/ui/components/skeleton";
import type { AuctionsViewModel } from "../../../view-model/useAuctionsViewModel";
import { CardsGrid } from "./cards-grid";
import { ContourPanel } from "./contour-panel";
import { FinishedRow } from "./finished-row";
import { LastKnown } from "./last-known";
import { LiveAuctions } from "./live-auctions";
import { LostPanel } from "./lost-panel";
import { QuietPanel } from "./quiet-panel";
import { SectionHeading } from "./section-heading";

type StageProps = Omit<AuctionsViewModel, "news" | "newsCount" | "pauseControl"> & { isPaused: boolean };

const TRADES = "Receiving and selling";
const CONNECTING = "Connecting to live auctions";
const ASKING_BOT = "Asking the bot what is happening now.";
const AWAITING_MARKETPLACE = "The bot is opening its connection to the marketplace.";

export function Stage(props: StageProps) {
    const { status, activity, auctions, trades, playingId, watchedCount, isPaused, clock } = props;
    const known = [...auctions, ...trades];
    const isLive = status.kind === "live" || status.kind === "returning";
    return (
        <>
            {status.kind === "lost" && <LostPanel status={status} />}
            {status.kind === "lost" && known.length > 0 && (
                <LastKnown cards={known} since={status.since} clock={clock} />
            )}
            {status.kind === "connecting" && (
                <ContourPanel title={CONNECTING} note={activity ? AWAITING_MARKETPLACE : ASKING_BOT} />
            )}
            {isLive && auctions.length > 0 && <LiveAuctions auctions={auctions} playingId={playingId} clock={clock} />}
            {isLive && auctions.length === 0 && activity && (
                <QuietPanel quiet={activity.quiet} watchedCount={watchedCount} isPaused={isPaused} clock={clock} />
            )}
            {activity && <FinishedRow activity={activity} clock={clock} />}
            {status.kind !== "lost" && trades.length > 0 && (
                <section aria-label={TRADES} className="flex shrink-0 flex-col gap-3">
                    <SectionHeading title={TRADES} />
                    <CardsGrid label={TRADES} cards={trades} playingId={playingId} clock={clock} />
                </section>
            )}
            {!activity && status.kind === "connecting" && <Skeleton aria-hidden className="h-14 shrink-0" />}
        </>
    );
}
