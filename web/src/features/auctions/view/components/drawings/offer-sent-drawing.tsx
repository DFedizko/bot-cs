import { SteamMark } from "../marks/steam-mark";

export function OfferSentDrawing() {
    return (
        <>
            <path className="stroke-line-strong" d="M28 62h64" />
            <circle className="fill-surface stroke-accent" cx="18" cy="62" r="9" />
            <circle className="fill-surface" cx="104" cy="62" r="9" />
            <g className="action-offer-cross">
                <circle className="fill-surface stroke-none" cx="62" cy="62" r="17" />
                <SteamMark x="46" y="46" width="32" height="32" />
            </g>
            <path className="action-sent-check stroke-accent" d="M60 28l7 7 13-14" />
        </>
    );
}
