import { RifleMark } from "../marks/rifle-mark";

export function MatchFoundDrawing() {
    return (
        <>
            <g className="action-ring-close">
                <circle cx="60" cy="50" r="27" />
                <path d="M60 13v12M60 75v12M23 50h12M85 50h12" />
            </g>
            <g className="action-target-enter">
                <RifleMark x="40" y="42.7" width="40" height="14.5" />
            </g>
            <path className="action-match-check stroke-accent" d="M90 21l6 6 12-13" />
        </>
    );
}
