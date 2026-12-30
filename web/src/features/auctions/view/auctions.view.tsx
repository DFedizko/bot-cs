import { useId, useState } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/components/button";
import { countFinishingAuctions } from "../model/pause/count-finishing-auctions";
import { explainDisabledPause } from "../model/pause/explain-disabled-pause";
import type { AuctionsViewModel } from "../view-model/useAuctionsViewModel";
import { ActivitySummary } from "./components/activity-summary";
import { PauseButton } from "./components/pause/pause-button";
import { PauseNotices } from "./components/pause/pause-notices";
import { CardsGrid } from "./components/stage/cards-grid";
import { Stage } from "./components/stage/stage";
import { Terminal } from "./components/terminal/terminal";
import { TerminalPeek } from "./components/terminal/terminal-peek";

type AuctionsViewProps = AuctionsViewModel & { renderTopbar: (summary: ReactNode) => ReactNode };
type TerminalPlace = "never-opened" | "open" | "closed";

const NO_LINES: [] = [];
const ESCAPE = "Escape";

export function AuctionsView({ news, newsCount, renderTopbar, pauseControl, ...live }: AuctionsViewProps) {
    const [place, setPlace] = useState<TerminalPlace>("never-opened");
    const { status, activity, auctions, playingId, watchedCount, clock } = live;
    const reasonId = useId();
    const reason = explainDisabledPause(pauseControl);
    const isPaused = pauseControl.pause?.paused ?? false;
    const isCurrent = status.kind === "live" || (status.kind === "lost" && status.lost === "marketplace");
    const lines = activity?.lines ?? NO_LINES;
    const isOpen = place === "open";
    const close = () => setPlace("closed");
    const closeWithEscape = ({ key }: KeyboardEvent) => {
        if (isOpen && key === ESCAPE) close();
    };
    return (
        <>
            {renderTopbar(
                <>
                    <ActivitySummary status={status} auctions={auctions} isPaused={isPaused} clock={clock} />
                    <PauseButton control={pauseControl} reasonId={reason ? reasonId : undefined} />
                </>,
            )}
            <p role="status" className="sr-only">
                {news && <span key={newsCount}>{news}</span>}
            </p>
            <PauseNotices
                control={pauseControl}
                reason={reason}
                reasonId={reasonId}
                finishingCount={isCurrent ? countFinishingAuctions(auctions) : null}
                clock={clock}
            />
            <section
                aria-label="Auctions"
                onKeyDown={closeWithEscape}
                className="flex min-h-0 flex-1 xl:gap-4 xl:p-6 xl:pt-4"
            >
                <div
                    className={cn(
                        "@container min-w-0 flex-1 overflow-y-auto p-3 md:p-4 xl:p-0",
                        isOpen && "max-xl:hidden",
                    )}
                >
                    <div className={cn("flex min-h-full flex-col gap-3", status.kind === "returning" && "opacity-60")}>
                        <Stage {...live} isPaused={isPaused} />
                    </div>
                </div>
                <div className={cn("flex min-w-0 flex-col gap-3 xl:w-85", isOpen ? "max-xl:flex-1" : "max-xl:hidden")}>
                    {isOpen && (
                        <div className="@container flex shrink-0 flex-col gap-3 p-3 pb-0 xl:hidden">
                            <CardsGrid
                                label="First auction"
                                cards={auctions.slice(0, 1)}
                                playingId={playingId}
                                clock={clock}
                                isStale={status.kind !== "live"}
                            />
                            <Button variant="secondary" autoFocus onClick={close}>
                                Close terminal
                            </Button>
                        </div>
                    )}
                    <Terminal
                        lines={lines}
                        status={status}
                        watchedCount={watchedCount}
                        isPaused={isPaused}
                        clock={clock}
                        isOpen={isOpen}
                        className="flex min-h-0 flex-1"
                    />
                </div>
            </section>
            {!isOpen && (
                <TerminalPeek latest={lines.at(-1)} hasFocus={place === "closed"} onOpen={() => setPlace("open")} />
            )}
        </>
    );
}
