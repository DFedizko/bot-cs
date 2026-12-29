import { RifleMark } from "../marks/rifle-mark";

export function ReversedDrawing() {
    return (
        <>
            <circle cx="34" cy="40" r="22" />
            <g className="action-skin-return">
                <RifleMark x="16" y="33.5" width="36" height="13" />
            </g>
            <path className="action-turn-arrow stroke-warning" d="M44 78h42a19 19 0 0 0 0-38H68M77 31l-9 9 9 9" />
        </>
    );
}
