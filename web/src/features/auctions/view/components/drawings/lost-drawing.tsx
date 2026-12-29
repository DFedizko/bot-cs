import { RifleMark } from "../marks/rifle-mark";

export function LostDrawing() {
    return (
        <>
            <path className="stroke-line-strong" d="M14 84h92" />
            <circle className="stroke-muted" cx="36" cy="50" r="20" />
            <g className="action-target-drift opacity-45">
                <RifleMark x="70" y="43" width="38" height="13.7" />
            </g>
        </>
    );
}
