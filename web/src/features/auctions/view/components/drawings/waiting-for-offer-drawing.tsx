import { SteamMark } from "../marks/steam-mark";

export function WaitingForOfferDrawing() {
    return (
        <>
            <circle className="stroke-line-strong" cx="60" cy="48" r="34" />
            <SteamMark className="fill-muted" x="41" y="29" width="38" height="38" />
            <circle className="action-orbit fill-ink" cx="60" cy="14" r="4" />
        </>
    );
}
